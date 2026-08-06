export interface MissedCallInput {
  fromNumber: string;
  toNumber: string;
}

export interface VoiceAutoResponseResult {
  sent: boolean;
  simulated: boolean;
  responseBody: string;
}

export interface VoiceProvider {
  /** Dispara a resposta automática (ex: SMS) pra uma chamada perdida. */
  handleMissedCall(input: MissedCallInput): Promise<VoiceAutoResponseResult>;
}
