import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  console.log('🌱 Seeding database...');

  // Clean existing data (order matters due to FK constraints)
  await prisma.notification.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.application.deleteMany();
  await prisma.petPhoto.deleteMany();
  await prisma.healthRecord.deleteMany();
  await prisma.pet.deleteMany();
  await prisma.shelter.deleteMany();
  await prisma.user.deleteMany();

  // ── Users ──────────────────────────────────────────────────────────────────

  const adminId = uuidv4();
  const staff1Id = uuidv4();
  const staff2Id = uuidv4();
  const adopter1Id = uuidv4();
  const adopter2Id = uuidv4();

  const passwordHash = await bcrypt.hash('Password1!', 10);

  await prisma.user.createMany({
    data: [
      {
        id: adminId,
        email: 'admin@pawpath.app',
        passwordHash,
        name: 'Platform Admin',
        role: 'ADMIN',
      },
      {
        id: staff1Id,
        email: 'staff@happypaws.org',
        passwordHash,
        name: 'Happy Paws Staff',
        role: 'SHELTER_STAFF',
      },
      {
        id: staff2Id,
        email: 'staff@cityrescue.org',
        passwordHash,
        name: 'City Rescue Staff',
        role: 'SHELTER_STAFF',
      },
      {
        id: adopter1Id,
        email: 'alice@example.com',
        passwordHash,
        name: 'Alice Johnson',
        role: 'ADOPTER',
      },
      {
        id: adopter2Id,
        email: 'bob@example.com',
        passwordHash,
        name: 'Bob Smith',
        role: 'ADOPTER',
      },
    ],
  });

  // ── Shelters ───────────────────────────────────────────────────────────────

  const shelter1Id = uuidv4();
  const shelter2Id = uuidv4();

  await prisma.shelter.createMany({
    data: [
      {
        id: shelter1Id,
        name: 'Happy Paws Rescue',
        description: 'A loving no-kill shelter dedicated to finding forever homes.',
        street: '123 Bark Avenue',
        city: 'Springfield',
        state: 'IL',
        zipCode: '62701',
        phone: '555-0100',
        email: 'info@happypaws.org',
        website: 'https://happypaws.org',
        isApproved: true,
        ownerId: staff1Id,
      },
      {
        id: shelter2Id,
        name: 'City Animal Rescue',
        description: 'Rescuing animals from the streets of the city since 2010.',
        street: '456 Meow Lane',
        city: 'Chicago',
        state: 'IL',
        zipCode: '60601',
        phone: '555-0200',
        email: 'info@cityrescue.org',
        isApproved: true,
        ownerId: staff2Id,
      },
    ],
  });

  // ── Pets ───────────────────────────────────────────────────────────────────

  const pet1Id = uuidv4();
  const pet2Id = uuidv4();
  const pet3Id = uuidv4();
  const pet4Id = uuidv4();
  const pet5Id = uuidv4();

  await prisma.pet.createMany({
    data: [
      {
        id: pet1Id,
        name: 'Buddy',
        species: 'DOG',
        breed: 'Labrador Retriever',
        ageInMonths: 24,
        gender: 'MALE',
        size: 'LARGE',
        color: 'Golden',
        description: 'Buddy is a playful and gentle Lab who loves fetch and belly rubs. He is great with kids and other dogs.',
        temperament: ['playful', 'gentle', 'friendly', 'energetic'],
        isSterilized: true,
        isVaccinated: true,
        isMicrochipped: true,
        status: 'AVAILABLE',
        shelterId: shelter1Id,
      },
      {
        id: pet2Id,
        name: 'Luna',
        species: 'CAT',
        breed: 'Domestic Shorthair',
        ageInMonths: 18,
        gender: 'FEMALE',
        size: 'SMALL',
        color: 'Black and white',
        description: 'Luna is a calm and affectionate cat who loves lounging in sunny spots. She prefers quiet households.',
        temperament: ['calm', 'affectionate', 'independent'],
        isSterilized: true,
        isVaccinated: true,
        isMicrochipped: false,
        status: 'AVAILABLE',
        shelterId: shelter1Id,
      },
      {
        id: pet3Id,
        name: 'Rocky',
        species: 'DOG',
        breed: 'German Shepherd',
        ageInMonths: 36,
        gender: 'MALE',
        size: 'LARGE',
        color: 'Black and tan',
        description: 'Rocky is a loyal and intelligent shepherd. He is trained in basic obedience and loves outdoor adventures.',
        temperament: ['loyal', 'intelligent', 'protective', 'active'],
        isSterilized: true,
        isVaccinated: true,
        isMicrochipped: true,
        status: 'AVAILABLE',
        shelterId: shelter2Id,
      },
      {
        id: pet4Id,
        name: 'Daisy',
        species: 'RABBIT',
        breed: 'Holland Lop',
        ageInMonths: 8,
        gender: 'FEMALE',
        size: 'SMALL',
        color: 'White',
        description: 'Daisy is a curious and social rabbit who loves to explore. She has been litter trained.',
        temperament: ['curious', 'social', 'gentle'],
        isSterilized: false,
        isVaccinated: true,
        isMicrochipped: false,
        status: 'AVAILABLE',
        shelterId: shelter2Id,
      },
      {
        id: pet5Id,
        name: 'Milo',
        species: 'CAT',
        breed: 'Maine Coon',
        ageInMonths: 12,
        gender: 'MALE',
        size: 'MEDIUM',
        color: 'Orange tabby',
        description: 'Milo is a majestic Maine Coon with a huge personality. He gets along well with dogs.',
        temperament: ['playful', 'sociable', 'dog-friendly'],
        isSterilized: true,
        isVaccinated: true,
        isMicrochipped: true,
        status: 'AVAILABLE',
        shelterId: shelter1Id,
      },
    ],
  });

  // ── Pet Photos (placeholder URLs) ──────────────────────────────────────────

  await prisma.petPhoto.createMany({
    data: [
      { id: uuidv4(), url: 'https://picsum.photos/seed/buddy/800/600', isPrimary: true, petId: pet1Id },
      { id: uuidv4(), url: 'https://picsum.photos/seed/buddy2/800/600', isPrimary: false, petId: pet1Id },
      { id: uuidv4(), url: 'https://picsum.photos/seed/luna/800/600', isPrimary: true, petId: pet2Id },
      { id: uuidv4(), url: 'https://picsum.photos/seed/rocky/800/600', isPrimary: true, petId: pet3Id },
      { id: uuidv4(), url: 'https://picsum.photos/seed/daisy/800/600', isPrimary: true, petId: pet4Id },
      { id: uuidv4(), url: 'https://picsum.photos/seed/milo/800/600', isPrimary: true, petId: pet5Id },
    ],
  });

  console.log('✅ Seed complete');
  console.log('\n📋 Test accounts (all use password: Password1!)');
  console.log('   admin@pawpath.app        → ADMIN');
  console.log('   staff@happypaws.org      → SHELTER_STAFF (Happy Paws)');
  console.log('   staff@cityrescue.org     → SHELTER_STAFF (City Rescue)');
  console.log('   alice@example.com        → ADOPTER');
  console.log('   bob@example.com          → ADOPTER');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
