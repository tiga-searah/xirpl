import type { MascotPose, MascotTool } from '#lib/types/mascot.ts';

export interface PicketDay {
  day: string;
  members: string[];
  color: string;
  lightColor: string;
  borderColor: string;
  iconColor: string;
  /** Mascot on the card: a different mood and tool per day. */
  pose: MascotPose;
  tool: MascotTool;
}

export interface TimeSlot {
  period: string;
  start: string;
  end: string;
  type?: 'class' | 'break' | 'event';
}

export interface Lesson {
  time: string;
  subject: string;
  teacher: string;
  room?: string;
  color: string;
  /** Cell content for the timetable grid (optional; the timeline only uses `color`). */
  bg?: string;
  startTime: string;
  endTime: string;
}

export interface Day {
  name: string;
  lessons: Lesson[];
}

export interface TimetableCell {
  period: number;
  span: number;
  lesson: Lesson | null;
}
