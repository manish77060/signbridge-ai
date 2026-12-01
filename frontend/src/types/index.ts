export interface Landmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export interface PredictionResult {
  sign: string;
  display_name: string;
  confidence: number;
  is_valid: boolean;
  status: string;
  probabilities: Record<string, number>;
  latency_ms: number;
}

export interface VocabularyItem {
  id: string;
  sign_name: string;
  display_name: string;
  category: string;
  difficulty: string;
  description: string;
  hand_shape: string;
  movement: string;
  usage_example: string;
  reference_icon: string;
}

export interface ModelInfo {
  model_name: string;
  model_type: string;
  num_classes: number;
  classes: string[];
  feature_dimension: number;
  test_accuracy: number;
  precision_macro: number;
  recall_macro: number;
  f1_macro: number;
  dataset_samples: number;
  signers_count: number;
  is_loaded: boolean;
  status: string;
}

export interface AnalyticsData {
  total_predictions: number;
  successful_predictions: number;
  unrecognized_count: number;
  live_recognition_rate: number;
  test_set_accuracy: number;
  average_confidence: number;
  top_signs: {
    sign: string;
    display_name: string;
    count: number;
    last_detected?: string;
  }[];
  recent_activity: {
    id: number;
    sign: string;
    display_name: string;
    confidence: number;
    was_valid: boolean;
    timestamp: string;
  }[];
  model_metadata: ModelInfo;
}

export interface HistoryItem {
  id: number;
  sign_name: string;
  display_name: string;
  confidence: number;
  was_valid: boolean;
  sentence_context?: string;
  created_at: string;
}

export interface CivicGrievanceData {
  id?: number;
  ticket_id: string;
  raw_audio_transcript: string;
  language_code: string;
  citizen_name: string;
  phone_number: string;
  location_address: string;
  department: string;
  category: string;
  urgency: 'Emergency' | 'High' | 'Medium' | 'Low' | string;
  formal_description: string;
  spoken_response: string;
  status: string;
  sla_hours: number;
  created_at?: string;
}

export interface SampleScenario {
  title: string;
  lang: string;
  lang_label: string;
  transcript: string;
  expected_dept: string;
  urgency: string;
}

