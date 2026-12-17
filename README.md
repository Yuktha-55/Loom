# Loom – Social Media Platform

Loom is a modern social media web application where users can connect, share their thoughts, upload images, and interact with other users. It provides a platform for creating posts, discovering people, following users, and engaging with content through likes and comments.

## Features

### User Authentication
- User registration and login.
- Secure password hashing using bcrypt.
- JWT-based authentication.
- Protected routes for authenticated users.

### User Profiles
- View user profiles.
- Update profile information, including name, bio, and profile picture.
- Follow and unfollow other users.
- View followers and following information.

### Posts and Feed
- Create text-based posts.
- Upload images with posts.
- View posts in a chronological feed.
- Like and unlike posts.
- Add comments to posts.
- Delete posts and comments with ownership-based authorization.

### Search and Explore
- Search for users by username or name.
- Search posts by their content.
- Discover content shared by other users.

## Tech Stack

**Frontend**
- HTML5
- CSS3
- JavaScript

**Backend**
- Node.js
- Express.js

**Database**
- MongoDB
- Mongoose

**Authentication and Security**
- JSON Web Tokens (JWT)
- bcryptjs
- Helmet
- Express Rate Limit
- CORS

**File Uploads**
- Multer

## Project Structure

```text
loom/
│
├── backend/
│   ├── config/
│   │   ├── db.js
│   │   └── multer.js
│   │
│   ├── middleware/
│   │   └── authMiddleware.js
│   │
│   ├── models/
│   │   ├── User.js
│   │   └── Post.js
│   │
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   └── postRoutes.js
│   │
│   ├── uploads/
│   └── server.js
│
├── frontend/
│
├── .env
├── .gitignore
├── package.json
└── package-lock.json
```

## Getting Started

### Prerequisites

Make sure you have the following installed:

- [Node.js](https://nodejs.org/)
- [MongoDB Community Server](https://www.mongodb.com/try/download/community)
- [Visual Studio Code](https://code.visualstudio.com/)

### Installation

**1. Clone the repository**

```bash
git clone <repository-url>
cd loom
```

**2. Install dependencies**

```bash
npm install
```

**3. Configure environment variables**

Create a `.env` file in the root directory:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/loom
JWT_SECRET=your_secret_key
NODE_ENV=development
```

Replace `your_secret_key` with a secure, randomly generated secret.

Make sure MongoDB is running before starting Loom.

**4. Start Loom**

```bash
npm run dev
```

This starts the API and serves the frontend from the same server. Open:

```text
http://localhost:5000
```

Open the app through this address (not Live Server) so the frontend and API share one origin.

## API Routes

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Log in |
| PATCH | `/api/auth/change-password` | Change password (needs current password) |
| GET | `/api/health` | Check the API and database connection |
| GET | `/api/users/me` | Get logged-in user's profile |
| PATCH | `/api/users/me` | Update profile |
| GET | `/api/users/search?q=` | Search users |
| GET | `/api/users/:username` | Get public user profile |
| POST | `/api/users/:id/follow` | Follow a user |
| DELETE | `/api/users/:id/follow` | Unfollow a user |
| POST | `/api/posts` | Create a post |
| GET | `/api/posts` | Retrieve the feed |
| POST | `/api/posts/upload` | Upload an image |
| POST | `/api/posts/:id/like` | Like or unlike a post |
| POST | `/api/posts/:id/comments` | Add a comment |
| DELETE | `/api/posts/:id/comments/:commentId` | Delete a comment |
| DELETE | `/api/posts/:id` | Delete a post |
| GET | `/api/posts/search?q=` | Search posts |

## Database Models

**User**
- Username
- Name
- Email
- Password
- Bio
- Profile picture
- Followers
- Following

**Post**
- User reference
- Text content
- Image
- Likes
- Comments
- Creation and update timestamps

## Security

- Passwords are hashed before storage.
- JWT authentication protects private endpoints.
- Helmet provides HTTP security headers.
- Express Rate Limit helps restrict excessive requests.
- CORS controls cross-origin access.
- File uploads are restricted by image type and file size.

## Project Goal

Loom aims to provide a simple yet functional social networking experience while demonstrating full-stack web development concepts, REST API design, database integration, authentication, file uploads, and user interaction systems.

---

**Loom – Connect. Share. Discover.**