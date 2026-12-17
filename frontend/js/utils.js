function showToast(message, isError = false) {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    document.body.appendChild(container);
  }
  const toast = document.createElement("div");
  toast.className = `toast ${isError ? "error" : ""}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function timeAgo(dateString) {
  if (!dateString) return "";
  const seconds = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateString).toLocaleDateString();
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderAvatar(user, sizeClass = "") {
  const pic = user?.profilePicture || user?.avatar;
  if (pic) {
    return `<img src="${resolveImageUrl(pic)}" alt="${escapeHtml(user?.name || "User")}" class="avatar ${sizeClass}" />`;
  }
  const initial = (user?.name || user?.username || "?").charAt(0).toUpperCase();
  return `<div class="avatar ${sizeClass}">${escapeHtml(initial)}</div>`;
}

function renderPostCard(post, currentUser, callbacks = {}) {
  const author = post.author || post.user || {};
  const authorId = author._id || author.id || post.userId;
  const currentUserId = currentUser?._id || currentUser?.id;
  const postId = post._id || post.id;
  const isOwner = currentUserId && String(authorId) === String(currentUserId);

  const text = post.content || post.text || "";
  const imagePath = post.image || post.url || post.path || post.filename || "";
  const likes = Array.isArray(post.likes) ? post.likes : [];
  const isLiked = currentUserId && likes.some((l) => String(l._id || l) === String(currentUserId));
  const comments = Array.isArray(post.comments) ? post.comments : [];

  const card = document.createElement("article");
  card.className = "card";
  card.innerHTML = `
    <div class="post-header">
      <a href="profile.html?id=${encodeURIComponent(authorId || "")}" class="post-author">
        ${renderAvatar(author)}
        <div>
          <span class="author-name">${escapeHtml(author.name || author.username || "Unknown")}</span>
          <span class="author-meta">@${escapeHtml(author.username || "user")} · ${timeAgo(post.createdAt)}</span>
        </div>
      </a>
      ${isOwner ? `<button class="btn btn-danger delete-post-btn">Delete</button>` : ""}
    </div>
    ${text ? `<div class="post-body">${escapeHtml(text)}</div>` : ""}
    ${imagePath ? `<img src="${resolveImageUrl(imagePath)}" class="post-image" alt="Post image" />` : ""}
    <div class="post-actions">
      <button class="action-btn like-btn ${isLiked ? "liked" : ""}">
        ${isLiked ? "❤️" : "🤍"} <span class="like-count">${likes.length}</span>
      </button>
      <button class="action-btn toggle-comments-btn">
        💬 <span class="comment-count">${comments.length}</span>
      </button>
    </div>
    <div class="comments-section hidden">
      <div class="comments-list">
        ${comments
          .map(
            (c) => `
          <div class="comment-item">
            <strong>${escapeHtml(c.user?.name || c.user?.username || "User")}:</strong>
            ${escapeHtml(c.text || c.content || "")}
          </div>`
          )
          .join("")}
      </div>
      <form class="comment-form">
        <input type="text" class="input" placeholder="Write a comment..." required />
        <button type="submit" class="btn">Post</button>
      </form>
    </div>
  `;

  if (isOwner) {
    card.querySelector(".delete-post-btn").addEventListener("click", async () => {
      if (!confirm("Delete this post?")) return;
      try {
        await API.deletePost(postId);
        card.remove();
        showToast("Post deleted");
        if (callbacks.onDelete) callbacks.onDelete(postId);
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  const likeBtn = card.querySelector(".like-btn");
  likeBtn.addEventListener("click", async () => {
    try {
      const updated = await API.toggleLike(postId);
      const newLikes = updated.likes || (updated.post && updated.post.likes);
      if (Array.isArray(newLikes)) {
        const likedNow = newLikes.some((l) => String(l._id || l) === String(currentUserId));
        likeBtn.classList.toggle("liked", likedNow);
        likeBtn.innerHTML = `${likedNow ? "❤️" : "🤍"} <span class="like-count">${newLikes.length}</span>`;
      } else {
        const currentlyLiked = likeBtn.classList.toggle("liked");
        const countEl = likeBtn.querySelector(".like-count");
        const nextCount = parseInt(countEl.textContent, 10) + (currentlyLiked ? 1 : -1);
        likeBtn.innerHTML = `${currentlyLiked ? "❤️" : "🤍"} <span class="like-count">${Math.max(0, nextCount)}</span>`;
      }
    } catch (err) {
      showToast(err.message, true);
    }
  });

  const commentsSection = card.querySelector(".comments-section");
  card.querySelector(".toggle-comments-btn").addEventListener("click", () => {
    commentsSection.classList.toggle("hidden");
  });

  card.querySelector(".comment-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = e.target.querySelector("input");
    const commentText = input.value.trim();
    if (!commentText) return;
    try {
      await API.addComment(postId, commentText);
      const list = card.querySelector(".comments-list");
      const item = document.createElement("div");
      item.className = "comment-item";
      item.innerHTML = `<strong>${escapeHtml(currentUser?.name || currentUser?.username || "You")}:</strong> ${escapeHtml(commentText)}`;
      list.appendChild(item);
      const countEl = card.querySelector(".comment-count");
      countEl.textContent = parseInt(countEl.textContent, 10) + 1;
      input.value = "";
    } catch (err) {
      showToast(err.message, true);
    }
  });

  return card;
}
