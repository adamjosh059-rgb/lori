
export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  image?: { url: string; file?: File; part?: any };
  video?: { url: string; file?: File; part?: any };
  sources?: { uri: string; title: string }[];
}

export interface CharacterConfig {
  name: string;
  persona: string;
  backstory: string;
  avatar?: string;
  avatarVideo?: string;
}

export interface IntensityConfig {
  talkative: number;
  workFocused: number;
  social: number;
  intimate: number;
}

export interface LiveTranscriptEntry {
  speaker: 'user' | 'model';
  text: string;
}

export interface SessionSummary {
  id: string;
  name: string;
  lastUpdated: number;
}
