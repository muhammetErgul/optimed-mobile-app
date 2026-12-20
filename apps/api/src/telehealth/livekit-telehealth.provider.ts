import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ERROR_CODES } from '@optimed/shared';
import type { TelehealthProvider, TelehealthRoomResult } from './telehealth.provider';

/**
 * Placeholder skeleton for real WebRTC / LiveKit video consultation provider.
 * Implement only once vendor selection and Sağlık Bakanlığı Uzaktan Sağlık compliance are approved
 * (see `docs/roadmap-gaps.md` and `docs/integration-questions.md`).
 */
@Injectable()
export class LivekitTelehealthProvider implements TelehealthProvider {
  readonly name = 'livekit';

  createRoomSession(_params: {
    appointmentId: string;
    patientId: string;
    startsAt: Date;
  }): Promise<TelehealthRoomResult> {
    // TODO(telehealth): Issue signed LiveKit room token via server SDK with short TTL.
    return Promise.reject(
      new ServiceUnavailableException({
        code: ERROR_CODES.TELEHEALTH_NOT_IMPLEMENTED,
        message: 'Canlı e-Muayene görüntülü görüşme sağlayıcısı henüz yapılandırılmadı.',
      }),
    );
  }
}
