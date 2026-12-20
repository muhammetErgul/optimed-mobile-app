import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ERROR_CODES, type ContentCategoryName } from '@optimed/shared';

export const CMS_CONTENT_ADAPTER = Symbol('CMS_CONTENT_ADAPTER');

export interface CmsArticle {
  externalId: string;
  title: string;
  body: string;
  category: ContentCategoryName;
  imageUrl: string | null;
}

export interface CmsContentAdapter {
  readonly name: 'mock' | 'wordpress_rest';
  readonly isMock: boolean;
  fetchPublishedArticles(): Promise<CmsArticle[]>;
}

@Injectable()
export class MockCmsContentAdapter implements CmsContentAdapter {
  readonly name = 'mock' as const;
  readonly isMock = true;

  fetchPublishedArticles(): Promise<CmsArticle[]> {
    return Promise.resolve([
      {
        externalId: 'cms-demo-1',
        title: 'Mevsim Geçişlerinde Kalp Sağlığı İçin 5 Öneri',
        body: 'Düzenli yürüyüş, yeterli sıvı tüketimi ve periyodik tansiyon takibi kalp sağlığını destekler (örnek CMS içeriği).',
        category: 'kardiyoloji',
        imageUrl: null,
      },
      {
        externalId: 'cms-demo-2',
        title: 'Çocuklarda Yıllık Rutin Kontrol Takvimi',
        body: 'Büyüme ve gelişim takibi için düzenli çocuk sağlığı muayenelerini planlayabilirsiniz (örnek CMS içeriği).',
        category: 'cocuk_sagligi',
        imageUrl: null,
      },
    ]);
  }
}

/**
 * Placeholder adapter for `optimed.com.tr` CMS (WordPress / headless REST API).
 * Do NOT guess CMS endpoints or auth tokens; implement once credentials arrive.
 */
@Injectable()
export class OptimedWebCmsAdapter implements CmsContentAdapter {
  readonly name = 'wordpress_rest' as const;
  readonly isMock = false;

  fetchPublishedArticles(): Promise<CmsArticle[]> {
    // TODO(cms): Fetch published health blog posts from optimed.com.tr CMS REST endpoint.
    return Promise.reject(
      new ServiceUnavailableException({
        code: ERROR_CODES.INTERNAL,
        message: 'optimed.com.tr CMS bağlantısı henüz yapılandırılmadı.',
      }),
    );
  }
}
