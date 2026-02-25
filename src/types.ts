export interface Range {
  id: string;
  start: number;
  end: number;
  quota: number;
  remaining: number;
  single?: boolean;
}

export interface Group {
  id: string;
  name: string;
  color: string;
  ranges: Range[];
  priority: number; // Lower number = higher priority
}

export interface Item {
  id: string;
  value: string;
  groupId: string;
  rangeId: string;
  timestamp: number;
}

export const DEFAULT_GROUPS: Group[] = [
  { 
    id: 'g1', 
    name: 'Group 1', 
    color: 'text-cyan-400', 
    ranges: [{ id: 'r1', start: 1, end: 50, quota: 3, remaining: 3 }],
    priority: 1
  },
  { 
    id: 'g2', 
    name: 'Group 2', 
    color: 'text-purple-400', 
    ranges: [{ id: 'r2', start: 51, end: 100, quota: 2, remaining: 2 }],
    priority: 2
  },
];

export const DEFAULT_ITEMS: Item[] = [];
