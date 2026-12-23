export interface FaqItem {
  question: string;
  answer: string;
}

export interface FaqGroup {
  id: string;
  title: string;
  /** Short line under the group heading. */
  description?: string;
  items: FaqItem[];
}
