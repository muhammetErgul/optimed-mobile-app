/**
 * Development seed. ALL DATA BELOW IS FICTIONAL SAMPLE DATA (no real people, no real contact info).
 * Hospital names come from the brand; addresses/phones are intentionally left empty.
 * Idempotent: safe to run repeatedly.
 */
import {
  ContentStatus,
  DiscountEffectType,
  PrismaClient,
  type Department,
  type Hospital,
  type Organization,
} from '@prisma/client';
import { hashEmployeeRef, hashVerificationCode } from '../src/organizations/csv-parser';
import { BRANCH_DEPARTMENTS } from '../src/catalog/branch-departments';

const prisma = new PrismaClient();

const HOSPITALS = [
  { code: 'cerkezkoy', name: 'Optimed Çerkezköy', district: 'Çerkezköy' },
  { code: 'corlu', name: 'Optimed Çorlu', district: 'Çorlu' },
  { code: 'kapakli', name: 'Optimed Kapaklı', district: 'Kapaklı' },
] as const;

const DOCTOR_NAMES = [
  'Örnek Bir',
  'Örnek İki',
  'Örnek Üç',
  'Örnek Dört',
  'Örnek Beş',
  'Örnek Altı',
  'Örnek Yedi',
  'Örnek Sekiz',
  'Örnek Dokuz',
  'Örnek On',
] as const;

const CAMPAIGNS = [
  {
    slug: 'ornek-check-up',
    title: 'Örnek Check-up Kampanyası',
    percent: 15,
    priority: 10,
    combinable: true,
    orgScoped: false,
    conditions: { serviceCodes: ['CHK-FULL'] },
    description: 'Kapsamlı Check-Up paketinde %15 örnek kampanya indirimi.',
  },
  {
    slug: 'ornek-yeni-uye',
    title: 'Örnek Mobil Uygulama Fırsatı',
    percent: 10,
    priority: 5,
    combinable: true,
    orgScoped: false,
    conditions: { requiresMobileApp: true },
    description: 'Mobil uygulama üzerinden yapılan işlemlerde ek %10 örnek indirim.',
  },
  {
    slug: 'ornek-kurum-indirimi',
    title: 'Örnek Anlaşmalı Kurum İndirimi',
    percent: 20,
    priority: 20,
    combinable: false,
    orgScoped: true,
    conditions: {},
    description: 'Doğrulanmış anlaşmalı kurum çalışanlarına özel %20 örnek indirim.',
  },
] as const;

const ORGANIZATIONS = [
  { code: 'ORNEK-KURUM-1', name: 'Örnek Anlaşmalı Kurum 1' },
  { code: 'ORNEK-KURUM-2', name: 'Örnek Anlaşmalı Kurum 2' },
] as const;

const CONTENT_POSTS = [
  {
    category: 'kardiyoloji',
    hospitalCode: 'cerkezkoy',
    title: 'Kalp Sağlığınızı Korumak İçin 5 Günlük Alışkanlık',
    body: 'Düzenli yürüyüş, günlük tuz tüketiminin azaltılması, uyku düzeni ve yıllık kardiyoloji kontrolleri kalp-damar hastalıkları riskini belirgin biçimde düşürür. Göğüs ağrısı veya nefes darlığında gecikmeden hekime başvurun.',
  },
  {
    category: 'beslenme',
    hospitalCode: 'corlu',
    title: 'Mevsim Geçişlerinde Bağışıklığı Destekleyen Beslenme Rehberi',
    body: 'Yeterli su tüketimi, mevsim sebzeleri, probiyotik kaynakları ve dengeli protein alımı bağışıklık sisteminin normal fonksiyonunu destekler. Kişiye özel beslenme planı için beslenme uzmanınıza danışabilirsiniz.',
  },
  {
    category: 'cocuk_sagligi',
    hospitalCode: 'kapakli',
    title: 'Çocuklarda Düzenli Gelişim Takibi Neden Önemlidir?',
    body: 'Boy-kilo persentil izlemi, görme-işitme taramaları ve yaşa uygun aşılama takvimi çocukların sağlıklı büyüme sürecinin temel taşlarıdır.',
  },
  {
    category: 'kadin_sagligi',
    hospitalCode: 'cerkezkoy',
    title: 'Yıllık Kadın Sağlığı Kontrollerinde Unutulmaması Gerekenler',
    body: 'Erken tanı taramaları ve düzenli jinekolojik muayeneler yaşam kalitesini korumanın en etkili yoludur.',
  },
  {
    category: 'ortopedi',
    hospitalCode: 'corlu',
    title: 'Masa Başı Çalışanlar İçin Boyun ve Bel Sağlığı Önerileri',
    body: 'Her 45 dakikada kısa esneme molaları vermek ve ekranı göz hizasında konumlandırmak kas-iskelet ağrılarını azaltmaya yardımcı olur.',
  },
  {
    category: 'duyuru',
    hospitalCode: null,
    title: 'Optimed Mobil Sağlık Köşesi ve Online Hizmetler Yayında',
    body: 'Çerkezköy, Çorlu ve Kapaklı şubelerimizde randevu, tetkik sonuçları, reçete hatırlatıcı ve WhatsApp danışma hattına tek uygulamadan ulaşabilirsiniz.',
  },
] as const;

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed sample data in production.');
  }

  const hospitals: Hospital[] = [];
  const departments: Department[] = [];
  for (const h of HOSPITALS) {
    const hospital = await prisma.hospital.upsert({
      where: { code: h.code },
      update: {},
      create: { ...h, city: 'Tekirdağ' },
    });
    hospitals.push(hospital);

    const branchDepartments = BRANCH_DEPARTMENTS[h.code];
    await prisma.department.updateMany({
      where: {
        hospitalId: hospital.id,
        deletedAt: null,
        hbysDepartmentId: { startsWith: `hbys-dept-${h.code}-` },
        slug: { notIn: branchDepartments.map((department) => department.slug) },
      },
      data: { deletedAt: new Date() },
    });

    const hospitalDepartments: Department[] = [];
    for (const d of branchDepartments) {
      const hbysDepartmentId = `hbys-dept-${h.code}-${d.slug}`;
      const dept = await prisma.department.upsert({
        where: { hospitalId_slug: { hospitalId: hospital.id, slug: d.slug } },
        update: { name: d.name, hbysDepartmentId, deletedAt: null },
        create: { ...d, hospitalId: hospital.id, hbysDepartmentId },
      });
      hospitalDepartments.push(dept);
      departments.push(dept);
    }

    for (let index = 0; index < DOCTOR_NAMES.length; index += 1) {
      const dept = hospitalDepartments[index % hospitalDepartments.length]!;
      const hbysDoctorId = `hbys-doc-${h.code}-${dept.slug}-${Math.floor(index / hospitalDepartments.length) + 1}`;
      const existing = await prisma.doctor.findFirst({ where: { hbysDoctorId } });
      if (!existing) {
        await prisma.doctor.create({
          data: {
            fullName: `${DOCTOR_NAMES[index]} (${h.district})`,
            hospitalId: hospital.id,
            departmentId: dept.id,
            title: 'Uzm. Dr.',
            hbysDoctorId,
          },
        });
      }
    }
  }

  const orgs: Organization[] = [];
  for (const o of ORGANIZATIONS) {
    orgs.push(await prisma.organization.upsert({ where: { code: o.code }, update: {}, create: o }));
  }

  // Development-only sample pending employee on ORNEK-KURUM-1 (`SICIL-1001` / `KURUM-2026`).
  const jwtSecret = process.env.JWT_SECRET;
  const firstOrg = orgs[0];
  if (jwtSecret && firstOrg) {
    const empHash = hashEmployeeRef(jwtSecret, firstOrg.id, 'SICIL-1001');
    const existingMember = await prisma.organizationMember.findUnique({
      where: {
        organizationId_employeeRefHash: { organizationId: firstOrg.id, employeeRefHash: empHash },
      },
    });
    if (!existingMember) {
      await prisma.organizationMember.create({
        data: {
          organizationId: firstOrg.id,
          employeeRefHash: empHash,
          verificationCodeHash: hashVerificationCode(jwtSecret, firstOrg.id, 'KURUM-2026'),
          status: 'pending',
        },
      });
    }
  }

  for (const c of CAMPAIGNS) {
    const organizationId = c.orgScoped ? (orgs[0]?.id ?? null) : null;
    const campaign = await prisma.campaign.upsert({
      where: { slug: c.slug },
      update: { title: c.title, description: c.description, organizationId },
      create: { slug: c.slug, title: c.title, description: c.description, organizationId },
    });
    const existingRule = await prisma.discountRule.findFirst({
      where: { campaignId: campaign.id, deletedAt: null },
    });
    if (existingRule) {
      await prisma.discountRule.update({
        where: { id: existingRule.id },
        data: {
          effectValue: c.percent,
          priority: c.priority,
          combinable: c.combinable,
          conditions: c.conditions,
        },
      });
    } else {
      await prisma.discountRule.create({
        data: {
          campaignId: campaign.id,
          effectType: DiscountEffectType.percent,
          effectValue: c.percent,
          priority: c.priority,
          combinable: c.combinable,
          conditions: c.conditions,
        },
      });
    }
  }

  for (const post of CONTENT_POSTS) {
    const targetHospital = post.hospitalCode
      ? (hospitals.find((h) => h.code === post.hospitalCode) ?? null)
      : null;
    const existingPost = await prisma.contentPost.findFirst({
      where: { title: post.title, deletedAt: null },
    });
    if (existingPost) {
      await prisma.contentPost.update({
        where: { id: existingPost.id },
        data: {
          category: post.category,
          body: post.body,
          hospitalId: targetHospital?.id ?? null,
          status: ContentStatus.published,
          publishedAt: existingPost.publishedAt ?? new Date(),
        },
      });
    } else {
      await prisma.contentPost.create({
        data: {
          category: post.category,
          title: post.title,
          body: post.body,
          hospitalId: targetHospital?.id ?? null,
          status: ContentStatus.published,
          publishedAt: new Date(),
        },
      });
    }
  }

  const counts = {
    hospitals: await prisma.hospital.count(),
    departments: await prisma.department.count(),
    doctors: await prisma.doctor.count(),
    campaigns: await prisma.campaign.count(),
    organizations: await prisma.organization.count(),
    contentPosts: await prisma.contentPost.count(),
  };
  console.log('Seed completed:', counts);
}

main()
  .catch((error: unknown) => {
    console.error('Seed failed:', error instanceof Error ? error.message : 'unknown error');
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
