import { Client } from 'pg';
import * as bcrypt from 'bcrypt';

async function seed() {
  console.log('🌱 Starting Fremnatos Database Seeding...');

  const dbConfig = {
    host: process.env.POSTGRES_HOST || 'localhost',
    port: Number(process.env.POSTGRES_PORT) || 5433,
    user: process.env.POSTGRES_USER || 'postgres',
    password: process.env.POSTGRES_PASSWORD || 'root',
  };

  // 1. Seed Auth & User (Super Admin)
  const superAdminId = 'a0000000-0000-0000-0000-000000000001';
  const superAdminEmail = 'admin@fremnatos.org';
  const superAdminPasswordPlain = 'Admin@Fremnatos2026!';
  const hashedPassword = await bcrypt.hash(superAdminPasswordPlain, 10);

  // Connect to auth_db
  const authClient = new Client({ ...dbConfig, database: 'auth_db' });
  try {
    await authClient.connect();
    console.log('Connected to auth_db');

    // Create table if not exists or check
    const existingAdmin = await authClient.query(
      'SELECT id FROM auth_credentials WHERE email = $1',
      [superAdminEmail],
    );

    if (existingAdmin.rows.length === 0) {
      await authClient.query(
        `INSERT INTO auth_credentials (id, email, password, role, "isEmailVerified", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
        [superAdminId, superAdminEmail, hashedPassword, 'super_admin', true],
      );
      console.log(`✅ Created Super Admin in auth_db: ${superAdminEmail}`);
    } else {
      console.log(`ℹ️ Super Admin already exists in auth_db`);
    }
  } catch (err: any) {
    console.warn(`⚠️ auth_db seed notice:`, err.message);
  } finally {
    await authClient.end();
  }

  // Connect to user_db
  const userClient = new Client({ ...dbConfig, database: 'user_db' });
  try {
    await userClient.connect();
    console.log('Connected to user_db');

    const existingProfile = await userClient.query(
      'SELECT id FROM users WHERE id = $1',
      [superAdminId],
    );

    if (existingProfile.rows.length === 0) {
      await userClient.query(
        `INSERT INTO users (id, "firstName", "lastName", email, phone, city, bio, "isMember", role, status, "joinedAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())`,
        [
          superAdminId,
          'Aba G/Medhn',
          'Berhe Desta',
          superAdminEmail,
          '+251-342-401184',
          'Mekelle',
          'General Manager and Executive Lead at Fremnatos Charity Organization.',
          true,
          'super_admin',
          'active',
        ],
      );
      console.log(`✅ Created Super Admin profile in user_db`);
    } else {
      console.log(`ℹ️ Super Admin profile already exists in user_db`);
    }
  } catch (err: any) {
    console.warn(`⚠️ user_db seed notice:`, err.message);
  } finally {
    await userClient.end();
  }

  // Connect to content_db
  const contentClient = new Client({ ...dbConfig, database: 'content_db' });
  try {
    await contentClient.connect();
    console.log('Connected to content_db');

    const posts = [
      {
        title: 'New Building Mobilization Enters Public Support Phase',
        slug: 'new-building-mobilization-enters-public-support-phase',
        category: 'Program Update',
        image: '/hero-bg-2.jpg',
        readTime: '6 min read',
        author: 'Fremnatos Communications Team',
        excerpt:
          'After months of preparation, the New Building project has entered a public fundraising phase to expand safe capacity for children, elders, and mental health recovery participants currently on waitlists.',
        content:
          'Demand across branches has increased beyond planned occupancy, with admissions teams receiving urgent referrals that cannot be accommodated under current infrastructure limits. The building expansion is designed to add safe accommodation, treatment space, and support rooms for integrated care pathways. This includes capacity for child protection, elder care, and mental health rehabilitation services. Community support and partner contributions are now critical to accelerate construction milestones and reduce waitlist pressure.',
        views: 138,
        likes: 42,
      },
      {
        title: 'Community-Based Child Referrals Increased During Q1',
        slug: 'community-based-child-referrals-increased-during-q1',
        category: 'Impact Story',
        image: '/children-care.jpg',
        readTime: '4 min read',
        author: 'Child Protection Unit',
        excerpt:
          'Branch teams recorded increased emergency referrals for children requiring immediate protection, nutrition, and school reintegration support.',
        content:
          'Quarterly field reports show increased referrals from community leaders and partner responders, especially for children requiring urgent shelter and health stabilization. Case teams are prioritizing immediate safety, nutritional recovery, and psychosocial support before structured school reintegration planning.',
        views: 74,
        likes: 19,
      },
      {
        title: 'Elder Home Adds Daily Health Follow-Up Schedule',
        slug: 'elder-home-adds-daily-health-follow-up-schedule',
        category: 'Program Update',
        image: '/elderly-care.jpg',
        readTime: '3 min read',
        author: 'Elder Care Operations Team',
        excerpt:
          'A revised daily monitoring schedule now improves medication adherence and routine check-ins for high-risk elder residents.',
        content:
          'The updated follow-up model introduces twice-daily priority checks for residents with chronic conditions and medication-sensitive profiles. Clinical coordination now includes tighter handoff routines between caregivers and nursing teams, improving treatment continuity and reducing missed doses.',
        views: 58,
        likes: 24,
      },
      {
        title: 'Women Recovery Branch Expands Skills Training Intake',
        slug: 'women-recovery-branch-expands-skills-training-intake',
        category: 'Program Update',
        image: '/mentally-distressed-care.jpg',
        readTime: '5 min read',
        author: 'Women Recovery Program',
        excerpt:
          'The women branch increased intake for employment-focused training tracks linked to internal placement opportunities.',
        content:
          'Following stabilization milestones, additional participants are now entering practical tracks in food services, textile production, and branch operations support. Program leads aligned training schedules with recovery plans to balance clinical follow-up, counseling sessions, and job-readiness progression.',
        views: 82,
        likes: 31,
      },
    ];

    for (const post of posts) {
      const existing = await contentClient.query(
        'SELECT id FROM posts WHERE slug = $1',
        [post.slug],
      );
      if (existing.rows.length === 0) {
        await contentClient.query(
          `INSERT INTO posts (id, title, slug, category, image, "readTime", author, excerpt, content, views, likes, "isPublished", "createdAt", "updatedAt")
           VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, true, NOW(), NOW())`,
          [
            post.title,
            post.slug,
            post.category,
            post.image,
            post.readTime,
            post.author,
            post.excerpt,
            post.content,
            post.views,
            post.likes,
          ],
        );
        console.log(`✅ Seeded post: ${post.title}`);
      }
    }

    // Seed Events
    const events = [
      {
        title: 'Fremnatos Great Run 2026',
        slug: 'fremnatos-great-run-2026',
        category: 'Community Event',
        location: 'Mekelle Stadium & City Circuit',
        description:
          'Annual solidarity run bringing together over 5,000 community members, athletes, and partners to raise awareness and support for vulnerable children and elder care centers.',
        startDate: '2026-05-17 06:00:00+03',
        capacity: 5000,
      },
      {
        title: 'Mental Health Recovery Awareness & Sports Festival',
        slug: 'mental-health-recovery-awareness-sports-festival',
        category: 'Rehabilitation',
        location: 'Hawelti Ground, Mekelle',
        description:
          'Community sports tournament and open dialogue sessions celebrating recovery milestones and promoting inclusion for individuals facing mental health challenges.',
        startDate: '2026-06-20 08:30:00+03',
        capacity: 1000,
      },
    ];

    for (const event of events) {
      const existing = await contentClient.query(
        'SELECT id FROM events WHERE slug = $1',
        [event.slug],
      );
      if (existing.rows.length === 0) {
        await contentClient.query(
          `INSERT INTO events (id, title, slug, category, location, description, "startDate", capacity, "isPublished", "organizer", "createdAt", "updatedAt")
           VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, true, 'Fremnatos Charity', NOW(), NOW())`,
          [
            event.title,
            event.slug,
            event.category,
            event.location,
            event.description,
            event.startDate,
            event.capacity,
          ],
        );
        console.log(`✅ Seeded event: ${event.title}`);
      }
    }
  } catch (err: any) {
    console.warn(`⚠️ content_db seed notice:`, err.message);
  } finally {
    await contentClient.end();
  }

  console.log('🎉 Database Seeding Complete!');
}

seed().catch((err) => {
  console.error('❌ Seeding failed:', err);
  process.exit(1);
});
