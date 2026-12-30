import { PrismaClient, PublishStatus, ChurchStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();
async function main() {
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
        throw new Error("Set ADMIN_EMAIL to a valid email before seeding");
    }
    if (!adminPassword || adminPassword.length < 12 || adminPassword.length > 72) {
        throw new Error("Set ADMIN_PASSWORD to a password between 12 and 72 characters before seeding");
    }
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await prisma.user.upsert({
        where: { email: adminEmail },
        update: { passwordHash, role: "SUPER_ADMIN", emailVerified: true, suspended: false, deletedAt: null },
        create: {
            email: adminEmail,
            username: "lakatz-admin",
            name: "Lakatz Administrator",
            passwordHash,
            role: "SUPER_ADMIN",
            emailVerified: true
        }
    });
    if (adminEmail !== "admin@lakatz.local") {
        await prisma.user.updateMany({
            where: { email: "admin@lakatz.local", role: "SUPER_ADMIN" },
            data: { role: "USER" }
        });
    }
    const worship = await prisma.category.upsert({
        where: { slug: "worship" },
        update: {},
        create: { name: "Worship", slug: "worship", kind: "SERMON" }
    });
    await prisma.category.upsert({
        where: { slug: "nigerian-gospel" },
        update: {},
        create: { name: "Nigerian Gospel", slug: "nigerian-gospel", kind: "MUSIC" }
    });
    const church = await prisma.church.upsert({
        where: { slug: "riverside-community" },
        update: {},
        create: {
            name: "Riverside Community",
            slug: "riverside-community",
            officialEmail: "hello@riverside.example",
            country: "Nigeria",
            location: "Lagos",
            description: "A welcoming community for worship, teaching and service.",
            status: ChurchStatus.VERIFIED
        }
    });
    const preacher = await prisma.preacher.upsert({
        where: { slug: "adaeze-okafor" },
        update: {},
        create: {
            name: "Adaeze Okafor",
            slug: "adaeze-okafor",
            bio: "Teacher and worship leader.",
            churchId: church.id
        }
    });
    await prisma.sermon.upsert({
        where: { slug: "rooted-in-grace" },
        update: {},
        create: {
            title: "Rooted in Grace",
            slug: "rooted-in-grace",
            description: "A reflection on remaining grounded in grace through every season.",
            duration: 2784,
            language: "English",
            preachedAt: new Date("2026-10-18"),
            publishedAt: new Date(),
            status: PublishStatus.PUBLISHED,
            preacherId: preacher.id,
            churchId: church.id,
            bibleRefs: ["Ephesians 3:17", "Colossians 2:7"],
            categories: { create: [{ categoryId: worship.id }] }
        }
    });
    const artist = await prisma.artist.upsert({
        where: { slug: "amara-wells" },
        update: {},
        create: { name: "Amara Wells", slug: "amara-wells", bio: "A contemporary gospel worship artist.", churchId: church.id }
    });
    await prisma.song.upsert({
        where: { slug: "higher-ground" },
        update: {},
        create: {
            title: "Higher Ground",
            slug: "higher-ground",
            audioUrl: "/media/higher-ground.mp3",
            duration: 236,
            status: PublishStatus.PUBLISHED,
            publishedAt: new Date(),
            artistId: artist.id,
            churchId: church.id
        }
    });
    await prisma.book.upsert({
        where: { slug: "practising-presence" },
        update: {},
        create: {
            title: "Practising the Presence",
            slug: "practising-presence",
            author: "Lakatz Editorial",
            description: "A practical guide to daily prayer and quiet reflection.",
            fileUrl: "/media/practising-presence.pdf",
            fileFormat: "PDF",
            fileSize: 1240000,
            status: PublishStatus.PUBLISHED,
            publishedAt: new Date(),
            churchId: church.id
        }
    });
    await prisma.reel.upsert({
        where: { id: "seed-worship-moment" },
        update: {},
        create: {
            id: "seed-worship-moment",
            title: "A moment of worship",
            description: "Lifted in faith.",
            videoUrl: "/media/worship-moment.mp4",
            status: PublishStatus.PUBLISHED,
            publishedAt: new Date(),
            churchId: church.id
        }
    });
}
main()
    .catch((error) => {
    console.error(error);
    process.exit(1);
})
    .finally(async () => prisma.$disconnect());
