export const TELEHEALTH_PROVIDER = Symbol('TELEHEALTH_PROVIDER');

export interface TelehealthRoomResult {
  sessionId: string;
  roomUrl: string;
  joinToken: string;
  expiresAt: string;
  isMock: boolean;
}

export interface TelehealthProvider {
  readonly name: string;
  createRoomSession(params: {
    appointmentId: string;
    patientId: string;
    startsAt: Date;
  }): Promise<TelehealthRoomResult>;
}
