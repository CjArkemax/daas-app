export type Step = {
  id: string;
  taskId: string;
  userId: string;
  title: string;
  position: number;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
};
