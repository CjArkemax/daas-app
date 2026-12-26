"use client";

import { useState, useEffect, useRef } from 'react';
import { getRemainingSeconds, useTimerStore } from '@/lib/timer/store';
import { useSetupStore } from '@/lib/timer/setup-store';
import { saveFocusSession } from '@/actions/sessions';
import { formatDuration } from '@/lib/timer/format';
import { playBell } from '@/lib/timer/completion';
import { Button } from '@/components/ui/button';
import { CustomDurationOverlay } from './CustomDurationOverlay';
import TimerMinimized from './TimerMinimized';
import TimerRunning from './TimerRunning';
import { FullScreenTimer } from './FullScreenTimer';
import { SessionNoteForm } from './SessionNoteForm';

export default function GlobalTimer() {
    // all HOOKS 
    const [hydrated, setHydrated] = useState(false);
    const [now, setNow] = useState(() => Date.now());
    const [fullscreen, setFullscreen] = useState(false);
    const [minimized, setMinimized] = useState(false);
    const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

    const status = useTimerStore((s) => s.status);
    const startedAt = useTimerStore((s) => s.startedAt);
    const plannedSeconds = useTimerStore((s) => s.plannedSeconds);
    const taskTitle = useTimerStore((s) => s.taskTitle);
    const projectName = useTimerStore((s) => s.projectName);
    const pausedAt = useTimerStore((s) => s.pausedAt);
    const setupOpen = useSetupStore((s) => s.setup !== null);
    const clientSessionId = useTimerStore((s) => s.clientSessionId);

    const hasFiredRef = useRef(false);

    const remaining = getRemainingSeconds({ status, plannedSeconds, startedAt, pausedAt });

    // all EFFECTS 
    useEffect(() => setHydrated(true), []);

    useEffect(() => {
        const onVisible = () => {
            if (document.visibilityState === 'visible') setNow(Date.now());
        };
        document.addEventListener('visibilitychange', onVisible);
        window.addEventListener('focus', onVisible);
        window.addEventListener('pageshow', onVisible);
        return () => {
            document.removeEventListener('visibilitychange', onVisible);
            window.removeEventListener('focus', onVisible);
            window.removeEventListener('pageshow', onVisible);
        };
    }, []);

    useEffect(() => {
        if (status !== 'running' || !startedAt) return;
        setNow(Date.now());
        const id = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(id);
    }, [status, startedAt]);

    // Display the timer in both full and minimised screen
    useEffect(() => {
        document.title =
            status === 'running'
                ? `${formatDuration(remaining)} — DAAS`
                : status === 'paused'
                ? `⏸ ${formatDuration(remaining)} — DAAS`
                : 'DAAS';
    }, [status, remaining]);

    // completion use effect hook
    useEffect(() => {
        if (status !== 'running') return;
        if (remaining > 0) return;
        if (hasFiredRef.current) return;
        hasFiredRef.current = true;
        handleCompletion();
    }, [status, remaining]);

    useEffect(() => {
        if (status === 'idle' || status === 'completed') {
            setFullscreen(false);
        }
    }, [status]);

    // HANDLERS 
    function buildPayload() {
        const s = useTimerStore.getState();
        if (!s.startedAt || !s.clientSessionId || !s.projectId || !s.taskId) return null;
        return {
            clientSessionId: s.clientSessionId,
            projectId: s.projectId,
            taskId: s.taskId,
            sessionType: s.sessionType,
            status: 'completed' as const,
            startedAt: new Date(s.startedAt).toISOString(),
            endedAt: new Date(s.startedAt + s.plannedSeconds * 1000).toISOString(),
            plannedSeconds: s.plannedSeconds,
        };
    }

    async function handleCompletion() {
        const payload = buildPayload();
        if (!payload) return;

        playBell();
        setSaveState('saving');
        useTimerStore.setState({ status: 'completed' });

        try {
            const result = await saveFocusSession(payload);
            setSaveState(result.success ? 'saved' : 'error');
        } catch {
            setSaveState('error');
        }
    }

    async function handleStop() {
    const confirmed = window.confirm("Stop this session? Time will not be counted.");
    if (!confirmed) return;

    const s = useTimerStore.getState();
    if (s.startedAt && s.clientSessionId && s.projectId && s.taskId) {
        const endedAtMs = s.status === 'paused' && s.pausedAt ? s.pausedAt : Date.now();
        try {
            await saveFocusSession({
                clientSessionId: s.clientSessionId,
                projectId: s.projectId,
                taskId: s.taskId,
                sessionType: s.sessionType,
                status: 'cancelled',
                startedAt: new Date(s.startedAt).toISOString(),
                endedAt: new Date(endedAtMs).toISOString(),
                plannedSeconds: s.plannedSeconds,
            });
        } catch {
            // Network/save failure on stop 
        }
    }

    hasFiredRef.current = false;
    setSaveState('idle');
    setMinimized(false);
    setFullscreen(false);
    useTimerStore.getState().reset();
}

    function handleDone() {
        hasFiredRef.current = false;
        setSaveState('idle');
        setMinimized(false);
        setFullscreen(false);
        useTimerStore.getState().reset();
    }

    async function handleRetry() {
        const payload = buildPayload();
        if (!payload) return;
        setSaveState('saving');
        try {
            const result = await saveFocusSession(payload);
            setSaveState(result.success ? 'saved' : 'error');
        } catch {
            setSaveState('error');
        }
    }

    function handlePause() {
        useTimerStore.getState().pause();
    }

    function handleResume() {
        useTimerStore.getState().resume();
        setNow(Date.now());
    }

    // EARLY RETURNS (after all hooks) 
    if (!hydrated) return null;

    const overlay = setupOpen ? (
        <div className="relative z-60">
            <CustomDurationOverlay />
        </div>
    ) : null;

    if (status === 'idle') return overlay;

    // RENDER
    if (status === 'running' || status === 'paused') {
        const isPaused = status === 'paused';
        const fullscreenView = fullscreen ? (
          <div className="relative z-55">
                <FullScreenTimer
                    remainingSeconds={remaining}
                    isPaused={isPaused}
                    onPause={handlePause}
                    onResume={handleResume}
                    onExit={() => setFullscreen(false)}
                />
            </div>
        ) : null;
        return (
            <>
                {overlay}
                {fullscreenView}
                {minimized ? (
                    <TimerMinimized
                        remaining={formatDuration(remaining)}
                        taskTitle={taskTitle ?? ''}
                        isPaused={isPaused}
                        onExpand={() => setMinimized(false)}
                    />
                ) : (
                    <TimerRunning
                        remainingSeconds={remaining}
                        projectName={projectName ?? ''}
                        taskTitle={taskTitle ?? ''}
                        isPaused={isPaused}
                        onPause={handlePause}
                        onResume={handleResume}
                        onMinimize={() => setMinimized(true)}
                        onStop={handleStop}
                        onFullScreen={()=> setFullscreen(true)}
                    />
                )}
            </>
        );
    }

    return (
        <>
            {overlay}
            <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-background">
                <p className="text-5xl font-mono">00:00</p>
                {saveState === 'saving' && <p>Saving session...</p>}
                {saveState === 'saved' && <Button onClick={handleDone}>Done</Button>}
                {saveState === 'saved' && clientSessionId && (
                   <SessionNoteForm
                        key={clientSessionId}
                        clientSessionId={clientSessionId}
                    />
                )}
                {saveState === 'error' && (
                    <>
                        <p className="text-sm text-destructive">Save failed</p>
                        <Button variant="secondary" onClick={handleRetry}>Retry</Button>
                        <Button variant="ghost" onClick={handleDone}>Discard</Button>
                    </>
                )}
            </div>
        </>
    );
}
