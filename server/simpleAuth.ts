import session from "express-session";
import type { Express, RequestHandler } from "express";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";
import bcrypt from "bcrypt";

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: !!(process.env.REPL_ID && process.env.REPLIT_DOMAINS), // Auto-detect Replit deployment
      maxAge: sessionTtl,
    },
  });
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1); // Required for secure cookies behind proxy
  app.use(getSession());
  
  // Initialize default user if not exists
  await initializeDefaultUser();
}

async function initializeDefaultUser() {
  try {
    // Check for both old and new email formats
    let existingUser = await storage.getUserByEmail("desmond");
    if (!existingUser) {
      existingUser = await storage.getUserByEmail("desmond@eduassess.com");
    }
    if (!existingUser) {
      const hashedPassword = await bcrypt.hash("DefaultUser123!", 10);
      await storage.createUser({
        email: "desmond",
        name: "desmond",
        password: hashedPassword,
        role: "teacher"
      });
      console.log("Default user created: desmond / DefaultUser123!");
    }
  } catch (error) {
    console.error("Error initializing default user:", error);
  }
}

export const isAuthenticated: RequestHandler = (req, res, next) => {
  if (req.session && (req.session as any).userId) {
    return next();
  }
  return res.status(401).json({ message: "Unauthorized" });
};

export async function loginUser(email: string, password: string): Promise<{ user: any; success: boolean }> {
  try {
    const user = await storage.getUserByEmail(email);
    if (!user) {
      return { user: null, success: false };
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return { user: null, success: false };
    }

    return { user: { id: user.id, email: user.email, name: user.name, role: user.role }, success: true };
  } catch (error) {
    return { user: null, success: false };
  }
}