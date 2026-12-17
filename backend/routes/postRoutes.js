
import express from "express";
import mongoose from "mongoose";
import Post from "../models/post.js";
import protect from "../middleware/authMiddleware.js";
import upload from "../config/multer.js";

const router = express.Router();

// SEARCH POSTS
router.get("/search", async (req, res) => {
  try {
    const query = req.query.q?.trim();

    if (!query) {
      return res.status(400).json({
        message: "Please provide a search query."
      });
    }

    const safeQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const posts = await Post.find({
      content: { $regex: safeQuery, $options: "i" }
    })
      .populate("user", "username name profilePicture")
      .sort({ createdAt: -1 });

    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: "Post search failed." });
  }
});

// UPLOAD IMAGE
router.post("/upload", protect, upload.single("image"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      message: "Please select an image."
    });
  }

  res.status(201).json({
    message: "Image uploaded successfully!",
    image: `/uploads/${req.file.filename}`
  });
});

// CREATE POST
router.post("/", protect, upload.single("image"), async (req, res) => {
  try {
    const { content, image, text } = req.body;
    const postContent = (content || text || "").trim();

    if (!postContent && !image && !req.file) {
      return res.status(400).json({
        message: "A post must contain text or an image."
      });
    }

    const post = await Post.create({
      user: req.user._id,
      content: postContent,
      image: req.file ? `/uploads/${req.file.filename}` : (image || "")
    });

    await post.populate("user", "username name profilePicture");

    res.status(201).json({
      message: "Post created successfully!",
      post
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not create post."
    });
  }
});

// GET ALL POSTS
router.get("/", async (req, res) => {
  try {
    const posts = await Post.find()
      .populate("user", "username name profilePicture")
      .populate("comments.user", "username name profilePicture")
      .sort({ createdAt: -1 });

    res.json(posts);
  } catch (error) {
    res.status(500).json({
      message: "Could not retrieve posts."
    });
  }
});

// LIKE / UNLIKE POST
router.post("/:id/like", protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid post ID." });
    }

    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: "Post not found." });
    }

    const userId = req.user._id;
    const alreadyLiked = post.likes.some(
      id => id.toString() === userId.toString()
    );

    if (alreadyLiked) {
      post.likes.pull(userId);
    } else {
      post.likes.addToSet(userId);
    }

    await post.save();

    res.json({
      message: alreadyLiked ? "Post unliked." : "Post liked!",
      liked: !alreadyLiked,
      likesCount: post.likes.length,
      likes: post.likes
    });
  } catch (error) {
    res.status(500).json({ message: "Could not update like." });
  }
});

// ADD COMMENT
router.post("/:id/comments", protect, async (req, res) => {
  try {
    const { text } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid post ID." });
    }

    if (!text || !text.trim()) {
      return res.status(400).json({
        message: "Comment cannot be empty."
      });
    }

    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: "Post not found." });
    }

    post.comments.push({
      user: req.user._id,
      text: text.trim()
    });

    await post.save();
    await post.populate("comments.user", "username name profilePicture");

    res.status(201).json({
      message: "Comment added successfully!",
      comments: post.comments
    });
  } catch (error) {
    res.status(500).json({ message: "Could not add comment." });
  }
});

// DELETE COMMENT
router.delete("/:id/comments/:commentId", protect, async (req, res) => {
  try {
    if (
      !mongoose.isValidObjectId(req.params.id) ||
      !mongoose.isValidObjectId(req.params.commentId)
    ) {
      return res.status(400).json({ message: "Invalid ID." });
    }

    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: "Post not found." });
    }

    const comment = post.comments.id(req.params.commentId);

    if (!comment) {
      return res.status(404).json({ message: "Comment not found." });
    }

    const isCommentOwner =
      comment.user.toString() === req.user._id.toString();

    const isPostOwner =
      post.user.toString() === req.user._id.toString();

    if (!isCommentOwner && !isPostOwner) {
      return res.status(403).json({
        message: "You cannot delete this comment."
      });
    }

    comment.deleteOne();
    await post.save();

    res.json({ message: "Comment deleted successfully!" });
  } catch (error) {
    res.status(500).json({ message: "Could not delete comment." });
  }
});

// DELETE OWN POST
router.delete("/:id", protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid post ID." });
    }

    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: "Post not found." });
    }

    if (post.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "You can only delete your own posts."
      });
    }

    await post.deleteOne();

    res.json({ message: "Post deleted successfully!" });
  } catch (error) {
    res.status(500).json({ message: "Could not delete post." });
  }
});

export default router;
