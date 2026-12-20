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
import { DEPARTMENT_TRANSLATIONS } from '@optimed/shared';
import { hashEmployeeRef, hashVerificationCode } from '../src/organizations/csv-parser';
import { BRANCH_DEPARTMENTS, type HospitalBranchCode } from '../src/catalog/branch-departments';
import { OPTIMED_DOCTORS } from '../src/catalog/optimed-doctors';

const prisma = new PrismaClient();

function toAsciiSlug(input: string): string {
  return input
    .toLocaleLowerCase('tr-TR')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const HOSPITALS = [
  {
    code: 'cerkezkoy',
    name: 'Optimed Çerkezköy Hastanesi',
    district: 'Çerkezköy',
    address: 'G.M.K.P. Mah. Atatürk Cad. No: 118, 59500 Çerkezköy / Tekirdağ',
    phone: '+90 (282) 726 05 55',
  },
  {
    code: 'corlu',
    name: 'Optimed International Çorlu Hastanesi',
    district: 'Çorlu',
    address: 'Alipaşa Mah. Kılıç Ali Paşa Cad. No: 36/1, 59850 Çorlu / Tekirdağ',
    phone: '+90 (282) 726 05 55',
  },
  {
    code: 'kapakli',
    name: 'Optimed Kapaklı Hastanesi',
    district: 'Kapaklı',
    address: 'Cumhuriyet Mah. Mithatpaşa Cad. No: 15, 59510 Kapaklı / Tekirdağ',
    phone: '+90 (282) 726 05 55',
  },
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
    imageUrl:
      'https://optimed.com.tr/app/Images/kapsamli-erkek-check-up-paketi-40-yas-ustu_1752067272.webp',
    description: 'Kapsamlı Check-Up paketinde %15 örnek kampanya indirimi.',
    translations: {
      en: {
        title: 'Sample Check-Up Campaign',
        description: '15% sample campaign discount on the Comprehensive Check-Up package.',
      },
      ar: {
        title: 'حملة الفحص الشامل التجريبية',
        description: 'خصم تجريبي بنسبة 15٪ على باقة الفحص الطبي الشامل.',
      },
      bg: {
        title: 'Примерна Check-Up кампания',
        description: '15% примерна отстъпка за пакет „Цялостен Check-Up“.',
      },
      ro: {
        title: 'Campanie Check-Up Exemplu',
        description: '15% reducere exemplu la pachetul Check-Up Complet.',
      },
    },
  },
  {
    slug: 'ornek-yeni-uye',
    title: 'Örnek Mobil Uygulama Fırsatı',
    percent: 10,
    priority: 5,
    combinable: true,
    orgScoped: false,
    conditions: { requiresMobileApp: true },
    imageUrl:
      'https://optimed.com.tr/app/Images/kapsamli-kadin-check-up-paketi-40-yas-ustu_1752067671.webp',
    description: 'Mobil uygulama üzerinden yapılan işlemlerde ek %10 örnek indirim.',
    translations: {
      en: {
        title: 'Sample Mobile App Offer',
        description: 'Extra 10% sample discount on bookings and services made via the mobile app.',
      },
      ar: {
        title: 'عرض تطبيق الهاتف التجريبي',
        description: 'خصم إضافي تجريبي بنسبة 10٪ على العمليات عبر التطبيق.',
      },
      bg: {
        title: 'Примерна оферта за мобилното приложение',
        description: 'Допълнителни 10% отстъпка за услуги през мобилното приложение.',
      },
      ro: {
        title: 'Ofertă Exemplu pentru Aplicația Mobilă',
        description: 'Reducere suplimentară de 10% pentru serviciile accesate din aplicație.',
      },
    },
  },
  {
    slug: 'ornek-kurum-indirimi',
    title: 'Örnek Anlaşmalı Kurum İndirimi',
    percent: 20,
    priority: 20,
    combinable: false,
    orgScoped: true,
    conditions: {},
    imageUrl:
      'https://optimed.com.tr/app/Images/cocuk-check-up-paketi-6-16-yas_1752063215.webp',
    description: 'Doğrulanmış anlaşmalı kurum çalışanlarına özel %20 örnek indirim.',
    translations: {
      en: {
        title: 'Sample Partner Organization Discount',
        description: 'Exclusive 20% sample discount for verified partner organization employees.',
      },
      ar: {
        title: 'خصم المؤسسات المتعاقدة التجريبي',
        description: 'خصم خاص بنسبة 20٪ لموظفي المؤسسات المتعاقدة المعتمدين.',
      },
      bg: {
        title: 'Примерна отстъпка за договорна институция',
        description: 'Специална отстъпка от 20% за служители на верифицирани партньорски организации.',
      },
      ro: {
        title: 'Reducere Exemplu pentru Instituții Partenere',
        description: 'Reducere specială de 20% pentru angajații verificați ai instituțiilor partenere.',
      },
    },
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
    imageUrl:
      'https://optimed.com.tr/app/Images/standart-erkek-check-up-paketi-40-yas-ustu_1752067742.webp',
    title: 'Kalp Sağlığınızı Korumak İçin 5 Günlük Alışkanlık',
    body: 'Düzenli yürüyüş, günlük tuz tüketiminin azaltılması, uyku düzeni ve yıllık kardiyoloji kontrolleri kalp-damar hastalıkları riskini belirgin biçimde düşürür. Göğüs ağrısı veya nefes darlığında gecikmeden hekime başvurun.',
    translations: {
      en: {
        title: '5 Daily Habits to Protect Your Heart Health',
        body: 'Regular walking, lowering daily salt intake, consistent sleep, and annual cardiology check-ups significantly reduce cardiovascular risk. Seek medical attention promptly for chest pain or shortness of breath.',
      },
      ar: {
        title: '5 عادات يومية لحماية صحة قلبك',
        body: 'يساعد المشي المنتظم وتقليل الملح وتنظيم النوم والفحص السنوي للقلب على خفض مخاطر أمراض القلب والأوعية الدموية. راجع الطبيب فوراً عند ألم الصدر أو ضيق التنفس.',
      },
      bg: {
        title: '5 ежедневни навика за здраво сърце',
        body: 'Редовното ходене, ограничаването на солта, добрият сън и годишните кардиологични прегледи значително намаляват риска от сърдечно-съдови заболявания.',
      },
      ro: {
        title: '5 obiceiuri zilnice pentru protejarea inimii',
        body: 'Mersul regulat pe jos, reducerea consumului de sare, somnul regulat și controalele cardiologice anuale reduc semnificativ riscul cardiovascular.',
      },
    },
  },
  {
    category: 'beslenme',
    hospitalCode: 'corlu',
    imageUrl:
      'https://optimed.com.tr/app/Images/standart-kadin-check-up-paketi-40-yas-ustu_1752067851.webp',
    title: 'Mevsim Geçişlerinde Bağışıklığı Destekleyen Beslenme Rehberi',
    body: 'Yeterli su tüketimi, mevsim sebzeleri, probiyotik kaynakları ve dengeli protein alımı bağışıklık sisteminin normal fonksiyonunu destekler. Kişiye özel beslenme planı için beslenme uzmanınıza danışabilirsiniz.',
    translations: {
      en: {
        title: 'Nutrition Guide to Support Immunity During Seasonal Changes',
        body: 'Adequate hydration, seasonal vegetables, probiotics, and balanced protein intake support normal immune function. Consult your dietitian for a personalized nutrition plan.',
      },
      ar: {
        title: 'دليل التغذية لدعم المناعة خلال تغيّر الفصول',
        body: 'يساعد شرب الماء الكافي والخضروات الموسمية والبروبيوتيك وتوازن البروتين في دعم وظيفة المناعة الطبيعية. استشر أخصائي التغذية لخطة مناسبة لك.',
      },
      bg: {
        title: 'Хранителен наръчник за имунитет при смяна на сезоните',
        body: 'Достатъчният прием на вода, сезонните зеленчуци, пробиотиците и балансираният протеин подпомагат нормалната функция на имунната система.',
      },
      ro: {
        title: 'Ghid de nutriție pentru imunitate la schimbarea anotimpurilor',
        body: 'Hidratarea adecvată, legumele de sezon, probioticele și aportul echilibrat de proteine susțin funcționarea normală a sistemului imunitar.',
      },
    },
  },
  {
    category: 'cocuk_sagligi',
    hospitalCode: 'kapakli',
    imageUrl: 'https://optimed.com.tr/app/Images/check-up_1752062698.webp',
    title: 'Çocuklarda Düzenli Gelişim Takibi Neden Önemlidir?',
    body: 'Boy-kilo persentil izlemi, görme-işitme taramaları ve yaşa uygun aşılama takvimi çocukların sağlıklı büyüme sürecinin temel taşlarıdır.',
    translations: {
      en: {
        title: 'Why Regular Growth Monitoring Matters for Children',
        body: 'Tracking height and weight percentiles, vision and hearing screenings, and age-appropriate vaccination schedules are key pillars of healthy childhood development.',
      },
      ar: {
        title: 'لماذا تُعد متابعة نمو الأطفال بانتظام أمراً مهماً؟',
        body: 'تُعد متابعة الطول والوزن وفحوصات البصر والسمع وجدول التطعيمات المناسب للعمر ركائز أساسية للنمو الصحي للأطفال.',
      },
      bg: {
        title: 'Защо е важно редовното проследяване на развитието при децата?',
        body: 'Проследяването на ръста и теглото, скринингите за зрение и слух и ваксинационният календар са основите на здравословното детско развитие.',
      },
      ro: {
        title: 'De ce este importantă monitorizarea regulată a dezvoltării copiilor?',
        body: 'Urmărirea greutății și înălțimii, testele de vedere și auz și schema de vaccinare potrivită vârstei susțin creșterea sănătoasă a copiilor.',
      },
    },
  },
  {
    category: 'kadin_sagligi',
    hospitalCode: 'cerkezkoy',
    imageUrl: 'https://optimed.com.tr/app/Images/adet-gecikmesi_1797491901.webp',
    title: 'Yıllık Kadın Sağlığı Kontrollerinde Unutulmaması Gerekenler',
    body: 'Erken tanı taramaları ve düzenli jinekolojik muayeneler yaşam kalitesini korumanın en etkili yoludur.',
    translations: {
      en: {
        title: 'Key Reminders for Annual Women’s Health Check-Ups',
        body: 'Early-detection screenings and regular gynecological check-ups are the most effective way to protect long-term quality of life.',
      },
      ar: {
        title: 'أبرز الفحوصات في المتابعة السنوية لصحة المرأة',
        body: 'تُعد فحوصات الكشف المبكر والمتابعة النسائية الدورية الوسيلة الأكثر فاعلية للحفاظ على جودة الحياة.',
      },
      bg: {
        title: 'Какво да не пропускате при годишните профилактични прегледи за жени',
        body: 'Ранният скрининг и редовните гинекологични прегледи са най-ефективният начин за поддържане на добро качество на живот.',
      },
      ro: {
        title: 'Ce să nu uitați la controalele anuale de sănătate feminină',
        body: 'Screeningurile de depistare precoce și controalele ginecologice regulate sunt cele mai eficiente metode de protecție a calității vieții.',
      },
    },
  },
  {
    category: 'ortopedi',
    hospitalCode: 'corlu',
    imageUrl: 'https://optimed.com.tr/app/Images/yuz-felci_1797492110.webp',
    title: 'Masa Başı Çalışanlar İçin Boyun ve Bel Sağlığı Önerileri',
    body: 'Her 45 dakikada kısa esneme molaları vermek ve ekranı göz hizasında konumlandırmak kas-iskelet ağrılarını azaltmaya yardımcı olur.',
    translations: {
      en: {
        title: 'Neck and Lower Back Health Tips for Desk Workers',
        body: 'Taking short stretching breaks every 45 minutes and positioning your screen at eye level helps reduce musculoskeletal pain.',
      },
      ar: {
        title: 'نصائح لصحة الرقبة وأسفل الظهر للعاملين على المكاتب',
        body: 'يساعد أخذ استراحة تمدد قصيرة كل 45 دقيقة ووضع الشاشة بمستوى العين في تقليل آلام العضلات والمفاصل.',
      },
      bg: {
        title: 'Съвети за здравето на врата и кръста при работа на бюро',
        body: 'Кратките почивки за разтягане на всеки 45 минути и поставянето на екрана на нивото на очите помагат за намаляване на болките.',
      },
      ro: {
        title: 'Recomandări pentru sănătatea gâtului și spatelui la birou',
        body: 'Pauzele scurte de stretching la fiecare 45 de minute și poziționarea monitorului la nivelul ochilor reduc durerile musculo-scheletale.',
      },
    },
  },
  {
    category: 'duyuru',
    hospitalCode: null,
    imageUrl: 'https://optimed.com.tr/app/Images/site_1797428742.png',
    title: 'Optimed Mobil Sağlık Köşesi ve Online Hizmetler Yayında',
    body: 'Çerkezköy, Çorlu ve Kapaklı şubelerimizde randevu, tetkik sonuçları, reçete hatırlatıcı ve WhatsApp danışma hattına tek uygulamadan ulaşabilirsiniz.',
    translations: {
      en: {
        title: 'Optimed Mobile Health Corner & Online Services Are Live',
        body: 'Access appointments, test results, prescription reminders, and WhatsApp support across our Çerkezköy, Çorlu, and Kapaklı branches from one app.',
      },
      ar: {
        title: 'إطلاق ركن الصحة والخدمات الإلكترونية في تطبيق أوبتيميد',
        body: 'يمكنك الوصول إلى المواعيد ونتائج الفحوصات وتذكير الوصفات ودعم واتساب في فروعنا تشيركيزكوي وتشولو وكاباكلي من تطبيق واحد.',
      },
      bg: {
        title: 'Здравният кът и онлайн услугите на Оптимед вече са активни',
        body: 'Достъпвайте часове, резултати, напомняния за рецепти и WhatsApp съдействие за филиалите в Черкезкьой, Чорлу и Капаклъ от едно приложение.',
      },
      ro: {
        title: 'Colțul de Sănătate și serviciile online Optimed sunt disponibile',
        body: 'Accesați programările, rezultatele, mementourile de rețete și suportul WhatsApp din filialele Çerkezköy, Çorlu și Kapaklı dintr-o singură aplicație.',
      },
    },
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
      update: { name: h.name, district: h.district, city: 'Tekirdağ', address: h.address, phone: h.phone },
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
    const departmentBySlug = new Map<string, Department>();
    for (const d of branchDepartments) {
      const hbysDepartmentId = `hbys-dept-${h.code}-${d.slug}`;
      const dept = await prisma.department.upsert({
        where: { hospitalId_slug: { hospitalId: hospital.id, slug: d.slug } },
        update: { name: d.name, hbysDepartmentId, deletedAt: null },
        create: { ...d, hospitalId: hospital.id, hbysDepartmentId },
      });
      hospitalDepartments.push(dept);
      departments.push(dept);
      departmentBySlug.set(d.slug, dept);
    }

    // Deactivate fictional placeholder doctors without breaking historical appointment FKs.
    await prisma.doctor.updateMany({
      where: {
        hospitalId: hospital.id,
        hbysDoctorId: { startsWith: 'hbys-doc-' },
      },
      data: { isActive: false },
    });

    const branchDoctors = OPTIMED_DOCTORS.filter((doc) =>
      doc.branches.includes(h.code as HospitalBranchCode),
    );
    for (const doc of branchDoctors) {
      let dept = departmentBySlug.get(doc.departmentSlug);
      if (!dept) {
        const fallbackName =
          DEPARTMENT_TRANSLATIONS[doc.departmentSlug]?.tr ?? doc.departmentSlug;
        dept = await prisma.department.upsert({
          where: { hospitalId_slug: { hospitalId: hospital.id, slug: doc.departmentSlug } },
          update: { name: fallbackName, deletedAt: null },
          create: {
            hospitalId: hospital.id,
            slug: doc.departmentSlug,
            name: fallbackName,
            hbysDepartmentId: `optimed-dept-${h.code}-${doc.departmentSlug}`,
          },
        });
        departmentBySlug.set(doc.departmentSlug, dept);
        departments.push(dept);
      }

      const hbysDoctorId = `optimed-doc-${h.code}-${toAsciiSlug(doc.fullName)}`;
      const existing = await prisma.doctor.findFirst({ where: { hbysDoctorId } });
      if (existing) {
        await prisma.doctor.update({
          where: { id: existing.id },
          data: {
            fullName: doc.fullName,
            title: doc.title,
            departmentId: dept.id,
            photoUrl: doc.photoUrl,
            profileUrl: doc.profileUrl,
            bio: `${dept.name} · ${h.name}`,
            isActive: true,
            deletedAt: null,
          },
        });
      } else {
        await prisma.doctor.create({
          data: {
            fullName: doc.fullName,
            hospitalId: hospital.id,
            departmentId: dept.id,
            title: doc.title,
            photoUrl: doc.photoUrl,
            profileUrl: doc.profileUrl,
            bio: `${dept.name} · ${h.name}`,
            hbysDoctorId,
            isActive: true,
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
      update: {
        title: c.title,
        description: c.description,
        imageUrl: c.imageUrl,
        translations: c.translations,
        organizationId,
      },
      create: {
        slug: c.slug,
        title: c.title,
        description: c.description,
        imageUrl: c.imageUrl,
        translations: c.translations,
        organizationId,
      },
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
          imageUrl: post.imageUrl,
          translations: post.translations,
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
          imageUrl: post.imageUrl,
          translations: post.translations,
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
