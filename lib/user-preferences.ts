export interface UserPreferences {
  reading: {
    font_family: string;
    font_size: number;
    line_height: number;
    text_width: string;
    theme: string;
    auto_save: boolean;
    highlight_color: string;
    line_numbers: boolean;
    highlight_idioms: boolean;
    tts_enabled: boolean;
    tts_provider: string;
    enable_quizzes: boolean;
    enable_writing_prompts: boolean;
    enable_vocab_preview: boolean;
    enable_listening_challenge: boolean;
  };
  dictionary: {
    auto_lookup: boolean;
    show_register: boolean;
    show_etymology: boolean;
    def_language: string;
  };
  learning: {
    default_mastery: number;
    auto_add_vocab: boolean;
    cards_per_session: number;
    show_context: boolean;
  };
  display: {
    show_reading_time: boolean;
    high_contrast: boolean;
    screen_reader: boolean;
    keyboard_shortcuts: boolean;
    enable_animations: boolean;
  };
  privacy: {
    show_online_status?: boolean;
    allow_analytics: boolean;
    share_anonymous_data: boolean;
    public_profile: boolean;
  };
  performance: {
    offline_mode: boolean;
    preload_next_text: boolean;
  };
  developer: {
    debug_mode: boolean;
  };
}

export type ReaderPreferences = { [K in keyof UserPreferences]?: Partial<UserPreferences[K]> };
