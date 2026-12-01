import { PredictionResult, VocabularyItem, ModelInfo, AnalyticsData, HistoryItem, Landmark, CivicGrievanceData, SampleScenario } from '../types';

const API_BASE = '/api';

export const api = {
  async checkHealth(): Promise<{ status: string; model_loaded: boolean; vocabulary_count: number }> {
    const res = await fetch(`${API_BASE}/health`);
    if (!res.ok) throw new Error(`Health check failed: ${res.statusText}`);
    return res.json();
  },

  async getModelInfo(): Promise<ModelInfo> {
    const res = await fetch(`${API_BASE}/model/info`);
    if (!res.ok) throw new Error(`Failed to load model info: ${res.statusText}`);
    return res.json();
  },

  async predict(landmarks: Landmark[], confidenceThreshold: number = 0.65): Promise<PredictionResult> {
    const res = await fetch(`${API_BASE}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        landmarks,
        handedness: 'Right',
        confidence_threshold: confidenceThreshold,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || 'Prediction failed');
    }
    return res.json();
  },

  async resetSmoothing(): Promise<void> {
    await fetch(`${API_BASE}/predict/reset`, { method: 'POST' }).catch(() => {});
  },

  async getVocabulary(): Promise<VocabularyItem[]> {
    const res = await fetch(`${API_BASE}/vocabulary`);
    if (!res.ok) throw new Error(`Failed to fetch vocabulary: ${res.statusText}`);
    return res.json();
  },

  async getAnalytics(): Promise<AnalyticsData> {
    const res = await fetch(`${API_BASE}/analytics`);
    if (!res.ok) throw new Error(`Failed to fetch analytics: ${res.statusText}`);
    return res.json();
  },

  async getHistory(): Promise<HistoryItem[]> {
    const res = await fetch(`${API_BASE}/history`);
    if (!res.ok) throw new Error(`Failed to fetch history: ${res.statusText}`);
    return res.json();
  },

  async addHistory(data: { sign_name: string; display_name: string; confidence: number; was_valid: boolean; sentence_context?: string }): Promise<HistoryItem> {
    const res = await fetch(`${API_BASE}/history`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to record history');
    return res.json();
  },

  async clearHistory(): Promise<void> {
    await fetch(`${API_BASE}/history`, { method: 'DELETE' });
  },

  async parseVoiceTranscript(transcript: string, language_code: string = 'hi-IN'): Promise<CivicGrievanceData> {
    const res = await fetch(`${API_BASE}/civic/parse-voice`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript, language_code }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || 'Failed to parse voice');
    }
    return res.json();
  },

  async submitCivicGrievance(data: CivicGrievanceData): Promise<{ status: string; ticket_id: string; message: string; record: CivicGrievanceData }> {
    const res = await fetch(`${API_BASE}/civic/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || 'Failed to submit grievance');
    }
    return res.json();
  },

  async getCivicTickets(): Promise<CivicGrievanceData[]> {
    const res = await fetch(`${API_BASE}/civic/tickets`);
    if (!res.ok) throw new Error(`Failed to fetch tickets: ${res.statusText}`);
    return res.json();
  },

  async getCivicSamples(): Promise<SampleScenario[]> {
    const res = await fetch(`${API_BASE}/civic/samples`);
    if (!res.ok) throw new Error(`Failed to fetch samples: ${res.statusText}`);
    return res.json();
  }
};

