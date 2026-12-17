
import express from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import protect from "../middleware/authMiddleware.js";
import upload from "../config/multer.js";
import Post from "../models/post.js";

const router = express.Router();

// SEARCH USERS
router.get("/search", async (req, res) => {
  try {
    const query = req.query.q?.trim();

    if (!query) {
      return res.status(400).json({
        message: "Please provide a search query."
      });
    }

    const safeQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const users = await User.find({
      $or: [
        { username: { $regex: safeQuery, $options: "i" } },
        { name: { $regex: safeQuery, $options: "i" } }
      ]
    })
      .select("username name bio profilePicture followers following")
      .limit(20);

    res.json(users);
  } catch (error) {
    res.status(500).json({ message: "User search failed." });
  }
});

// GET LOGGED-IN USER PROFILE
router.get("/me", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select("-password -email");

    res.json(user);
  } catch (error) {
    res.status(500).json({
      message: "Could not retrieve profile."
    });
  }
});

// EDIT LOGGED-IN USER PROFILE
router.patch("/me", protect, upload.single("profilePicture"), async (req, res) => {
  try {
    const { name, bio, profilePicture } = req.body;

    const updates = {};

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({
          message: "Name cannot be empty."
        });
      }
      updates.name = name.trim();
    }

    if (bio !== undefined) {
      updates.bio = bio.trim();
    }

    if (profilePicture !== undefined) {
      updates.profilePicture = profilePicture.trim();
    }

    if (req.file) {
      updates.profilePicture = `/uploads/${req.file.filename}`;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "No profile fields provided."
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select("-password");

    res.json({
      message: "Profile updated successfully!",
      user
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not update profile."
    });
  }
});

// FOLLOW USER
router.post("/:id/follow", protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({
        message: "You cannot follow yourself."
      });
    }

    const targetUser = await User.findById(req.params.id);

    if (!targetUser) {
      return res.status(404).json({ message: "User not found." });
    }

    const isFollowing = req.user.following.some(
      id => id.toString() === targetUser._id.toString()
    );

    if (isFollowing) {
      await User.findByIdAndUpdate(req.user._id, { $pull: { following: targetUser._id } });
      await User.findByIdAndUpdate(targetUser._id, { $pull: { followers: req.user._id } });
    } else {
      await User.findByIdAndUpdate(req.user._id, { $addToSet: { following: targetUser._id } });
      await User.findByIdAndUpdate(targetUser._id, { $addToSet: { followers: req.user._id } });
    }

    res.json({
      message: isFollowing ? "User unfollowed successfully!" : "User followed successfully!",
      following: !isFollowing
    });
  } catch (error) {
    res.status(500).json({ message: "Could not follow user." });
  }
});

// UNFOLLOW USER
router.delete("/:id/follow", protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({
        message: "You cannot unfollow yourself."
      });
    }

    const targetUser = await User.findById(req.params.id);

    if (!targetUser) {
      return res.status(404).json({ message: "User not found." });
    }

    await User.findByIdAndUpdate(req.user._id, {
      $pull: { following: targetUser._id }
    });

    await User.findByIdAndUpdate(targetUser._id, {
      $pull: { followers: req.user._id }
    });

    res.json({ message: "User unfollowed successfully!" });
  } catch (error) {
    res.status(500).json({ message: "Could not unfollow user." });
  }
});

// GET PUBLIC USER PROFILE
router.get("/:username", async (req, res) => {
  try {
    const lookup = mongoose.isValidObjectId(req.params.username)
      ? { _id: req.params.username }
      : { username: req.params.username.toLowerCase() };

    const user = await User.findOne(lookup).select("-email -password");

    if (!user) {
      return res.status(404).json({
        message: "User not found."
      });
    }

    const posts = await Post.find({ user: user._id })
      .populate("user", "username name profilePicture")
      .populate("comments.user", "username name profilePicture")
      .sort({ createdAt: -1 });

    res.json({ user, posts });
  } catch (error) {
    res.status(500).json({
      message: "Could not retrieve user profile."
    });
  }
});

export default router;
