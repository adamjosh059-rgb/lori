
export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  image?: { url: string; file?: File };
  video?: { url: string; file?: File };
  sources?: { uri: string; title: string }[];
}

export interface CharacterConfig {
  name: string;
  persona: string;
  backstory: string;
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
