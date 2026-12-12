// DTO untuk fitur reader lama; tidak mengubah protokol penyimpanan.
export interface VocabularyReviewItem {id:string;word:string;definition:string;context_sentence?:string|null;context_source?:string|null;text_id?:string|null;position_offset?:number|null;interval?:number;repetition_count?:number;efactor?:number;mastery_level?:number;}
export interface ReadingQuiz {question:string;options:string[];correct_index:number;explanation:string;}
export interface WritingFeedback {grammar:number;vocabulary:number;coherence:number;feedback:string;corrected_text?:string;}
export interface ListeningQuestion {question:string;answer?:string;expected_answer:string;}
export interface ListeningFeedback {score:number;feedback:string;evaluations?:{is_correct:boolean;feedback:string;question_number:number;question?:string;user_answer?:string;correct_answer?:string}[];}
