-- DropForeignKey
ALTER TABLE "public"."patients" DROP CONSTRAINT "patients_user_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."patient_relations" DROP CONSTRAINT "patient_relations_patient_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."patient_relations" DROP CONSTRAINT "patient_relations_relative_user_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."departments" DROP CONSTRAINT "departments_hospital_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."doctors" DROP CONSTRAINT "doctors_hospital_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."doctors" DROP CONSTRAINT "doctors_department_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."appointments" DROP CONSTRAINT "appointments_patient_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."appointments" DROP CONSTRAINT "appointments_booked_by_user_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."appointments" DROP CONSTRAINT "appointments_hospital_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."appointments" DROP CONSTRAINT "appointments_department_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."appointments" DROP CONSTRAINT "appointments_doctor_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."results" DROP CONSTRAINT "results_patient_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."results" DROP CONSTRAINT "results_hospital_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."prescriptions" DROP CONSTRAINT "prescriptions_patient_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."prescriptions" DROP CONSTRAINT "prescriptions_doctor_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."campaigns" DROP CONSTRAINT "campaigns_hospital_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."campaigns" DROP CONSTRAINT "campaigns_organization_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."discount_rules" DROP CONSTRAINT "discount_rules_campaign_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."organization_members" DROP CONSTRAINT "organization_members_organization_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."organization_members" DROP CONSTRAINT "organization_members_user_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."orders" DROP CONSTRAINT "orders_user_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."orders" DROP CONSTRAINT "orders_patient_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."orders" DROP CONSTRAINT "orders_organization_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."orders" DROP CONSTRAINT "orders_appointment_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."payments" DROP CONSTRAINT "payments_order_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."notifications" DROP CONSTRAINT "notifications_user_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."content_posts" DROP CONSTRAINT "content_posts_hospital_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."consents" DROP CONSTRAINT "consents_user_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."ai_sessions" DROP CONSTRAINT "ai_sessions_user_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."ai_sessions" DROP CONSTRAINT "ai_sessions_patient_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."audit_logs" DROP CONSTRAINT "audit_logs_actor_user_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."audit_logs" DROP CONSTRAINT "audit_logs_patient_id_fkey";

-- DropTable
DROP TABLE "public"."users";

-- DropTable
DROP TABLE "public"."patients";

-- DropTable
DROP TABLE "public"."patient_relations";

-- DropTable
DROP TABLE "public"."hospitals";

-- DropTable
DROP TABLE "public"."departments";

-- DropTable
DROP TABLE "public"."doctors";

-- DropTable
DROP TABLE "public"."appointments";

-- DropTable
DROP TABLE "public"."results";

-- DropTable
DROP TABLE "public"."prescriptions";

-- DropTable
DROP TABLE "public"."campaigns";

-- DropTable
DROP TABLE "public"."discount_rules";

-- DropTable
DROP TABLE "public"."organizations";

-- DropTable
DROP TABLE "public"."organization_members";

-- DropTable
DROP TABLE "public"."orders";

-- DropTable
DROP TABLE "public"."payments";

-- DropTable
DROP TABLE "public"."notifications";

-- DropTable
DROP TABLE "public"."content_posts";

-- DropTable
DROP TABLE "public"."consents";

-- DropTable
DROP TABLE "public"."ai_sessions";

-- DropTable
DROP TABLE "public"."audit_logs";

-- DropEnum
DROP TYPE "public"."user_role";

-- DropEnum
DROP TYPE "public"."gender";

-- DropEnum
DROP TYPE "public"."relation_type";

-- DropEnum
DROP TYPE "public"."relation_scope";

-- DropEnum
DROP TYPE "public"."relation_status";

-- DropEnum
DROP TYPE "public"."appointment_status";

-- DropEnum
DROP TYPE "public"."result_type";

-- DropEnum
DROP TYPE "public"."discount_effect_type";

-- DropEnum
DROP TYPE "public"."order_status";

-- DropEnum
DROP TYPE "public"."payment_status";

-- DropEnum
DROP TYPE "public"."notification_channel";

-- DropEnum
DROP TYPE "public"."content_status";

-- DropEnum
DROP TYPE "public"."consent_type";

-- DropEnum
DROP TYPE "public"."ai_module";

-- DropEnum
DROP TYPE "public"."member_status";

