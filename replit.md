# EduAssess Pro

## Overview

EduAssess Pro is a comprehensive educational assessment platform that enables teachers to create, manage, and analyze student assessments. The application provides a complete ecosystem for educational content management, quiz generation, student progress tracking, and performance analytics. Built with a modern full-stack architecture, it serves teachers, students, and parents with role-specific dashboards and functionality.

## Recent Changes

### September 12, 2025
- **Fixed Remedial Quiz Integration**: Resolved critical issue where remedial quiz results were displayed separately instead of being integrated into main quiz reports. Remedial quiz data is now properly nested within each original quiz object as `remedialQuizzes` array, providing unified view of student performance across original and remedial assessments.
- **Unified Reporting Structure**: Updated `getStudentPerformanceReport` function to ensure consistent data structure where remedial quiz results appear linked to their parent quiz rather than as separate top-level sections.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The client-side application is built with React and TypeScript, utilizing a component-based architecture with shadcn/ui for consistent design patterns. The frontend employs:

- **React Router (Wouter)** for client-side navigation with a clean route structure
- **TanStack Query** for server state management and caching, providing optimistic updates and background synchronization
- **React Hook Form** with Zod validation for robust form handling and data validation
- **Tailwind CSS** with shadcn/ui components for consistent, accessible UI design
- **Custom CSS variables** for theming support (light/dark modes)

The architecture separates concerns with dedicated directories for pages, components, hooks, and utilities. Components are organized by feature (analytics, quiz, layout) with reusable UI primitives.

### Backend Architecture
The server runs on Node.js with Express, implementing a RESTful API architecture:

- **Express.js** serves as the web framework with middleware for logging, error handling, and request parsing
- **TypeScript** throughout for type safety and better developer experience
- **Modular route organization** with centralized route registration
- **Storage abstraction layer** that separates business logic from database operations
- **File upload support** via Multer for handling educational content attachments

The server architecture follows separation of concerns with dedicated modules for database connection, storage operations, and route handlers.

### Data Storage Solutions
The application uses PostgreSQL as the primary database with Drizzle ORM:

- **Neon Database** for managed PostgreSQL hosting with connection pooling
- **Drizzle ORM** provides type-safe database operations with schema-first design
- **Database schema** supports complex educational relationships: users, subjects, chapters, learning objectives, questions, quizzes, and student progress tracking
- **Migration system** via Drizzle Kit for schema versioning and deployment
- **Connection pooling** for optimal database performance

The schema design supports advanced educational features like Bloom's taxonomy levels, learning objective tracking, and detailed quiz analytics.

### Authentication and Authorization
The application implements role-based access control:

- **Multi-role system** supporting teachers, students, and parents
- **Session-based authentication** with secure cookie management
- **Role-specific route protection** and UI component rendering
- **User context management** throughout the application

### Build and Development System
The development workflow uses modern tooling:

- **Vite** for fast development server and optimized production builds
- **TypeScript compilation** with strict type checking across client and server
- **ESBuild** for server-side bundling and production optimization
- **Development middleware** with HMR and error overlay for enhanced developer experience
- **Path aliases** for clean import statements and better code organization

The build system supports both development and production environments with appropriate optimizations for each.

## External Dependencies

### Database and Hosting
- **Neon Database**: Managed PostgreSQL service providing scalable database hosting with connection pooling and modern PostgreSQL features
- **Replit**: Development and hosting platform with integrated deployment pipeline

### UI and Design System
- **Radix UI**: Headless component primitives for accessibility-compliant user interface components
- **shadcn/ui**: Pre-built component library built on Radix UI with consistent design patterns
- **Tailwind CSS**: Utility-first CSS framework for rapid UI development
- **Lucide React**: Icon library providing consistent iconography throughout the application

### Development and Build Tools
- **Vite**: Modern build tool providing fast development server and optimized production builds
- **TypeScript**: Type system for enhanced developer experience and code reliability
- **ESBuild**: Fast JavaScript bundler for server-side code compilation
- **Drizzle Kit**: Database migration and schema management tool

### Data Management
- **TanStack Query**: Powerful data synchronization library for server state management
- **React Hook Form**: Form library with built-in validation and performance optimization
- **Zod**: Schema validation library for runtime type checking and data validation
- **date-fns**: Utility library for date manipulation and formatting

### File Handling
- **Multer**: Middleware for handling multipart/form-data file uploads
- **Node.js File System**: Built-in modules for file operations and management