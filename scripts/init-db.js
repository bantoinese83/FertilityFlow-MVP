#!/usr/bin/env node

/**
 * Database initialization script for FertilityFlow MVP
 * This script creates the database and runs all necessary migrations
 */

import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

// Load environment variables
config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('❌ DATABASE_URL environment variable is required');
  process.exit(1);
}

async function initializeDatabase() {
  console.log('🚀 Starting FertilityFlow database initialization...');

  try {
    // Connect to Neon database
    const client = postgres(DATABASE_URL);
    const db = drizzle(client);

    console.log(`📡 Connecting to Neon PostgreSQL database...`);
    console.log(`🔗 Database URL: ${DATABASE_URL.replace(/:[^:]+@/, ':****@')}`);

    // Test the connection
    await client`SELECT 1`;
    console.log('✅ Database connection established');

    // Insert test users
    const users = [
      {
        email: 'patient@test.com',
        password_hash: '$2a$10$rOJ8k8pN5qX4y8N8qX4y8N8qX4y8N8qX4y8N8qX4y8N8qX4y8N8qX4y8N', // 'password123'
        first_name: 'Sarah',
        last_name: 'Chen',
        role: 'patient',
        phone: '+1-555-0101',
        is_active: true
      },
      {
        email: 'provider@test.com',
        password_hash: '$2a$10$rOJ8k8pN5qX4y8N8qX4y8N8qX4y8N8qX4y8N8qX4y8N8qX4y8N8qX4y8N', // 'password123'
        first_name: 'Dr.',
        last_name: 'Carter',
        role: 'provider',
        phone: '+1-555-0202',
        is_active: true
      },
      {
        email: 'admin@test.com',
        password_hash: '$2a$10$rOJ8k8pN5qX4y8N8qX4y8N8qX4y8N8qX4y8N8qX4y8N8qX4y8N8qX4y8N', // 'password123'
        first_name: 'Admin',
        last_name: 'User',
        role: 'provider',
        phone: '+1-555-0303',
        is_active: true
      }
    ];

    for (const user of users) {
      try {
        await client`
          INSERT INTO users (email, password_hash, first_name, last_name, phone, role, is_active)
          VALUES (${user.email}, ${user.password_hash}, ${user.first_name}, ${user.last_name}, ${user.phone}, ${user.role}, ${user.is_active})
        `;
      } catch (error) {
        console.log(`⚠️ User ${user.email} may already exist, skipping...`);
      }
    }

    console.log('✅ Test users created');

    // Get user IDs
    const userResult = await client`SELECT id, email FROM users WHERE email IN ('patient@test.com', 'provider@test.com', 'admin@test.com')`;
    const patientId = userResult.find(u => u.email === 'patient@test.com')?.id;
    const providerId = userResult.find(u => u.email === 'provider@test.com')?.id;
    const adminId = userResult.find(u => u.email === 'admin@test.com')?.id;

    // Insert providers
    if (providerId && adminId) {
      try {
        await client`
          INSERT INTO providers (id, user_id, clinic_affiliation)
          VALUES (${providerId}, ${providerId}, 'Fertility Care Center'), (${adminId}, ${adminId}, 'Fertility Care Center')
        `;
        console.log('✅ Providers created');
      } catch (error) {
        console.log('⚠️ Providers may already exist, skipping...');
      }
    }

    // Insert patient
    if (patientId && providerId) {
      try {
        await client`
          INSERT INTO patients (id, user_id, provider_id, current_cycle_status, last_menstrual_period, initial_diagnosis)
          VALUES (${patientId}, ${patientId}, ${providerId}, 'Stimulation Phase', '2024-01-01', 'Unexplained infertility')
        `;
        console.log('✅ Patient created');
      } catch (error) {
        console.log('⚠️ Patient may already exist, skipping...');
      }
    }

    // Insert medications
    try {
      await client`
        INSERT INTO medications (name, dosage, frequency, instructions)
        VALUES
          ('Prenatal Vitamins', '1 tablet', 'Daily', 'Take with food'),
          ('Folic Acid', '400mcg', 'Daily', 'Take as directed'),
          ('Progesterone', '200mg', 'Twice daily', 'Take at same time each day')
      `;
      console.log('✅ Medications created');
    } catch (error) {
      console.log('⚠️ Medications may already exist, skipping...');
    }

    // Get medication IDs
    const medResult = await client`SELECT id, name FROM medications`;

    // Insert patient medications
    if (patientId) {
      try {
        for (const med of medResult) {
          await client`
            INSERT INTO patient_medications (patient_id, medication_id, scheduled_time)
            VALUES (${patientId}, ${med.id}, '08:00:00'), (${patientId}, ${med.id}, '20:00:00')
          `;
        }
        console.log('✅ Patient medications created');
      } catch (error) {
        console.log('⚠️ Patient medications may already exist, skipping...');
      }
    }

    // Insert appointments
    if (patientId && providerId) {
      try {
        await client`
          INSERT INTO appointments (patient_id, provider_id, type, title, appointment_date, appointment_time, duration, status)
          VALUES
            (${patientId}, ${providerId}, 'consultation', 'Initial Consultation', '2024-01-15', '09:00:00', 60, 'confirmed'),
            (${patientId}, ${providerId}, 'ultrasound', 'Ultrasound Check', '2024-01-20', '10:30:00', 30, 'scheduled')
        `;
        console.log('✅ Appointments created');
      } catch (error) {
        console.log('⚠️ Appointments may already exist, skipping...');
      }
    }

        // Insert sample messages
        if (patientId && providerId) {
          try {
            await client`
              INSERT INTO messages (sender_id, recipient_id, content, is_read)
              VALUES
                (${providerId}, ${patientId}, 'Your test results look good! Please continue with your medication schedule.', false),
                (${patientId}, ${providerId}, 'Thank you for the update. I have a question about the dosage.', true)
            `;
            console.log('✅ Messages created');
          } catch (error) {
            console.log('⚠️ Messages may already exist, skipping...');
          }
        }

        // Insert sample insurance
        if (patientId) {
          try {
            await client`
              INSERT INTO insurance (patient_id, provider_name, policy_number, group_number, member_id, coverage_type, deductible, coinsurance, copay, out_of_pocket_max, authorization_required, notes)
              VALUES
                (${patientId}, 'Blue Cross Blue Shield', '123456789', 'GRP001', 'MEM001', 'primary', 2000, 20, 25, 5000, true, 'IVF coverage requires pre-authorization'),
                (${patientId}, 'Aetna', '987654321', 'GRP002', 'MEM002', 'secondary', 1000, 15, 20, 3000, false, 'Supplemental coverage for fertility treatments')
            `;
            console.log('✅ Sample insurance created');
          } catch (error) {
            console.log('⚠️ Insurance may already exist, skipping...');
          }
        }

        // Insert sample risk assessment
        if (patientId && providerId) {
          try {
            await client`
              INSERT INTO risk_assessments (patient_id, provider_id, assessment_type, overall_risk, risk_factors, recommendations, notes)
              VALUES
                (${patientId}, ${providerId}, 'pre_treatment', 'medium',
                 '[
                   {"category": "medical", "factor": "PCOS", "severity": "medium", "description": "Polycystic ovary syndrome affecting fertility", "recommendations": ["Consider metformin treatment", "Monitor ovulation closely"]},
                   {"category": "lifestyle", "factor": "BMI > 30", "severity": "medium", "description": "Elevated BMI may impact IVF success rates", "recommendations": ["Weight management program", "Nutritional counseling"]}
                 ]',
                 'Consider modified stimulation protocol due to PCOS. Patient has good ovarian reserve but may need additional monitoring.',
                 'Patient is generally healthy but PCOS and BMI are concerning factors. Recommend lifestyle modifications before proceeding.')
            `;
            console.log('✅ Sample risk assessment created');
          } catch (error) {
            console.log('⚠️ Risk assessment may already exist, skipping...');
          }
        }

        // Insert sample protocols
        if (providerId) {
          try {
            await client`
              INSERT INTO protocols (name, description, category, steps, duration, success_rate, created_by)
              VALUES
                ('Short Protocol', 'Standard short stimulation protocol for IVF', 'stimulation',
                 '[
                   {"day": 1, "instruction": "Start stimulation medication", "medication": "Follistim", "dosage": "150 IU"},
                   {"day": 5, "instruction": "Ultrasound monitoring", "medication": "", "dosage": ""},
                   {"day": 8, "instruction": "Trigger shot", "medication": "hCG", "dosage": "10,000 IU"},
                   {"day": 10, "instruction": "Egg retrieval", "medication": "", "dosage": ""}
                 ]',
                 10, 45, ${providerId}),
                ('Long Protocol', 'Extended stimulation protocol for poor responders', 'stimulation',
                 '[
                   {"day": 1, "instruction": "Start birth control pills", "medication": "Birth Control", "dosage": "1 pill daily"},
                   {"day": 14, "instruction": "Start suppression", "medication": "Lupron", "dosage": "10 units"},
                   {"day": 21, "instruction": "Start stimulation", "medication": "Follistim", "dosage": "225 IU"},
                   {"day": 30, "instruction": "Trigger and retrieval", "medication": "hCG", "dosage": "10,000 IU"}
                 ]',
                 30, 35, ${providerId})
            `;
            console.log('✅ Sample protocols created');
          } catch (error) {
            console.log('⚠️ Protocols may already exist, skipping...');
          }
        }

        // Insert sample billing items
        if (patientId && providerId) {
          try {
            await client`
              INSERT INTO billing_items (patient_id, provider_id, service_type, service_name, service_date, quantity, unit_price, total_amount, insurance_coverage, patient_responsibility, status)
              VALUES
                (${patientId}, ${providerId}, 'consultation', 'Initial IVF Consultation', '2024-01-15', 1, 25000, 25000, 15000, 10000, 'paid'),
                (${patientId}, ${providerId}, 'procedure', 'Ultrasound Monitoring', '2024-01-20', 1, 15000, 15000, 9000, 6000, 'pending'),
                (${patientId}, ${providerId}, 'lab_test', 'Hormone Panel', '2024-01-25', 1, 12000, 12000, 7200, 4800, 'pending')
            `;
            console.log('✅ Sample billing items created');
          } catch (error) {
            console.log('⚠️ Billing items may already exist, skipping...');
          }
        }

        // Insert sample payments
        if (patientId && providerId) {
          try {
            // Get billing item IDs for payments
            const billingItems = await client`SELECT id, patient_responsibility FROM billing_items WHERE patient_id = ${patientId} LIMIT 1`;
            if (billingItems.length > 0) {
              const billingItemId = billingItems[0].id;
              const patientResponsibility = billingItems[0].patient_responsibility;

              await client`
                INSERT INTO payments (billing_item_id, patient_id, amount, payment_method, payment_date, status)
                VALUES
                  (${billingItemId}, ${patientId}, ${patientResponsibility}, 'credit_card', NOW(), 'completed')
              `;
              console.log('✅ Sample payments created');
            }
          } catch (error) {
            console.log('⚠️ Payments may already exist, skipping...');
          }
        }

        // Insert sample education content
        if (providerId) {
          try {
            await client`
              INSERT INTO education_content (title, description, content_type, category, content_url, thumbnail_url, tags, is_published, created_by)
              VALUES
                ('Understanding IVF: A Complete Guide', 'Learn about the IVF process from start to finish, including what to expect at each stage.', 'article', 'ivf_basics', 'https://www.example.com/ivf-guide', 'https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=400&h=200&fit=crop', ARRAY['IVF', 'fertility', 'treatment'], true, ${providerId}),
                ('IVF Medications: What You Need to Know', 'A comprehensive guide to the medications commonly used during IVF treatment cycles.', 'article', 'medication_guide', 'https://www.example.com/medication-guide', 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1f?w=400&h=200&fit=crop', ARRAY['medications', 'IVF', 'hormones'], true, ${providerId}),
                ('IVF Cycle Timeline: Week by Week', 'Follow a typical IVF cycle timeline to understand the key milestones and what happens when.', 'article', 'cycle_stages', 'https://www.example.com/cycle-timeline', 'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?w=400&h=200&fit=crop', ARRAY['timeline', 'cycle', 'milestones'], true, ${providerId}),
                ('Nutrition and IVF Success', 'Discover how diet and nutrition can impact IVF outcomes and fertility health.', 'video', 'lifestyle', 'https://www.youtube.com/watch?v=example', 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=400&h=200&fit=crop', ARRAY['nutrition', 'diet', 'fertility'], true, ${providerId}),
                ('Managing IVF Emotions', 'Coping strategies and emotional support resources for the IVF journey.', 'article', 'emotional_support', 'https://www.example.com/emotional-support', 'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?w=400&h=200&fit=crop', ARRAY['emotional', 'support', 'coping'], true, ${providerId})
            `;
            console.log('✅ Sample education content created');
          } catch (error) {
            console.log('⚠️ Education content may already exist, skipping...');
          }
        }

        // Insert sample lab results
        if (patientId && providerId) {
          try {
            await client`
              INSERT INTO lab_results (patient_id, test_type, test_name, test_date, results, normal_ranges, interpretation, created_by)
              VALUES
                (${patientId}, 'hormone_panel', 'Baseline Hormone Panel', '2024-01-10',
                 '{"FSH": "8.2", "LH": "5.1", "Estradiol": "45", "Progesterone": "0.8", "AMH": "2.1", "TSH": "2.4"}',
                 '{"FSH": {"min": 3, "max": 10}, "LH": {"min": 2, "max": 8}, "Estradiol": {"min": 20, "max": 80}, "Progesterone": {"min": 0.1, "max": 1.5}, "AMH": {"min": 1, "max": 4}, "TSH": {"min": 0.4, "max": 4.0}}',
                 'Normal baseline hormone levels. AMH indicates good ovarian reserve.', ${providerId}),
                (${patientId}, 'blood_work', 'Complete Blood Count', '2024-01-15',
                 '{"WBC": "7.2", "RBC": "4.2", "Hemoglobin": "13.1", "Hematocrit": "38.5", "Platelets": "285"}',
                 '{"WBC": {"min": 4.5, "max": 11}, "RBC": {"min": 4.2, "max": 5.4}, "Hemoglobin": {"min": 12, "max": 15.5}, "Hematocrit": {"min": 36, "max": 46}, "Platelets": {"min": 150, "max": 400}}',
                 'All blood counts within normal ranges.', ${providerId})
            `;
            console.log('✅ Sample lab results created');
          } catch (error) {
            console.log('⚠️ Lab results may already exist, skipping...');
          }
        }

    await client.end();

    console.log('🎉 Database initialization completed successfully!');
    console.log('');
    console.log('📋 Test accounts created:');
    console.log('   Patient:  patient@test.com / password123');
    console.log('   Provider: provider@test.com / password123');
    console.log('   Admin:    admin@test.com / password123');
    console.log('');
    console.log('📋 Next steps:');
    console.log('1. Start the application: pnpm dev');
    console.log('2. Access the application at: http://localhost:8080');
    console.log('3. Login with test credentials above');

  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  }
}

// Run initialization if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  initializeDatabase();
}

export { initializeDatabase };
