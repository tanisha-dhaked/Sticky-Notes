// Enhanced Sticky Notes App
// Modular, extensible, and feature-rich

document.addEventListener("DOMContentLoaded", () => {
  // Element refs
  const noteForm = document.getElementById("noteForm");
  const noteText = document.getElementById("noteText");
  const categoryInput = document.getElementById("categoryInput");
  const tagsInput = document.getElementById("tagsInput");
  const backgroundColor = document.getElementById("backgroundColor");
  const textColor = document.getElementById("textColor");
  const notesContainer = document.getElementById("notesContainer");
  const searchInput = document.getElementById("searchInput");
  const sortSelect = document.getElementById("sortSelect");
  const themeSelect = document.getElementById("themeSelect");
  const notification = document.getElementById("notification");
  const reminderInput = document.getElementById("reminderInput");
  const imageInput = document.getElementById("imageInput");
  const exportNotesBtn = document.getElementById("exportNotes");
  const importNotesBtn = document.getElementById("importNotes");
  const tagFilterInput = document.getElementById("tagFilterInput");

  // State
  let notes = JSON.parse(localStorage.getItem("notes2")) || [];
  let editNoteId = null;
  let lastDeletedNote = null;
  let customTheme = JSON.parse(localStorage.getItem("customTheme")) || null;

  // Load theme & defaults
  function applyTheme(theme) {
    if (theme === "dark") {
      document.body.setAttribute("data-theme", "dark");
    } else if (theme === "custom" && customTheme) {
      for (const key in customTheme) {
        document.documentElement.style.setProperty(key, customTheme[key]);
      }
    } else {
      document.body.removeAttribute("data-theme");
    }
  }
  themeSelect.value = localStorage.getItem("theme") || "light";
  applyTheme(themeSelect.value);

  // Initial render
  renderNotes();

  // Theme select
  themeSelect.addEventListener("change", () => {
    localStorage.setItem("theme", themeSelect.value);
    applyTheme(themeSelect.value);
  });

  // Save default colors
  backgroundColor.addEventListener("change", () => {
    localStorage.setItem("defaultBgColor2", backgroundColor.value);
  });
  textColor.addEventListener("change", () => {
    localStorage.setItem("defaultTextColor2", textColor.value);
  });

  // Rich text formatting
  document.querySelectorAll(".rich-text-toolbar button").forEach(btn => {
    btn.addEventListener("click", () => {
      formatRichText(btn.dataset.format);
    });
  });
  function formatRichText(type) {
    document.execCommand(type === "ul" ? "insertUnorderedList" : type);
    noteText.focus();
    if (type === "image") imageInput.click();
    if (type === "link") {
      const url = prompt("Enter URL:");
      if (url) document.execCommand("createLink", false, url);
    }
  }
  imageInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = function(evt) {
        document.execCommand("insertImage", false, evt.target.result);
      };
      reader.readAsDataURL(file);
    }
  });

  // Create / Update notes
  noteForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (noteText.innerHTML.trim() === "") {
      showNotification("Note cannot be empty!");
      return;
    }
    if (editNoteId) {
      updateNote(editNoteId, noteText.innerHTML, categoryInput.value, tagsInput.value, reminderInput.value);
    } else {
      createNote(
        noteText.innerHTML,
        categoryInput.value,
        tagsInput.value,
        backgroundColor.value,
        textColor.value,
        reminderInput.value,
        null // image handled in content
      );
    }
    saveNotes();
    renderNotes();
    noteForm.reset();
    noteText.innerHTML = "";
  });

  // Export/Import
  exportNotesBtn.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(notes)], {type: "application/json"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "notes.json";
    a.click();
    URL.revokeObjectURL(url);
  });
  importNotesBtn.addEventListener("click", () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json";
    input.onchange = e => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = evt => {
          try {
            notes = JSON.parse(evt.target.result);
            saveNotes();
            renderNotes();
            showNotification("Notes imported!");
          } catch {
            showNotification("Import failed!");
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
  });

  // Search, Sort, Tag Filter
  searchInput.addEventListener("input", renderNotes);
  sortSelect.addEventListener("change", renderNotes);
  tagFilterInput.addEventListener("input", renderNotes);

  // Keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.key === "n") noteText.focus();
    if (e.ctrlKey && e.key === "s") exportNotesBtn.click();
    if (e.ctrlKey && e.key === "i") importNotesBtn.click();
  });

  // Core functions
  function createNote(content, category, tags, bgColor, txtColor, reminder, image) {
    notes.push({
      id: Date.now(),
      content,
      category: category || "",
      tags: tags ? tags.split(",").map(t => t.trim()) : [],
      backgroundColor: bgColor,
      color: txtColor,
      createdAt: Date.now(),
      pinned: false,
      reminder: reminder || null,
      image: image || null
    });
  }
  function updateNote(id, content, category, tags, reminder) {
    const note = notes.find(n => n.id === id);
    if (note) {
      note.content = content;
      note.category = category || "";
      note.tags = tags ? tags.split(",").map(t => t.trim()) : [];
      note.reminder = reminder || null;
      editNoteId = null;
    }
  }
  function deleteNote(id) {
    const idx = notes.findIndex(n => n.id === id);
    if (idx > -1) {
      lastDeletedNote = notes.splice(idx, 1)[0];
      saveNotes();
      renderNotes();
      showNotification("Note deleted.", true);
    }
  }
  function undoDelete() {
    if (lastDeletedNote) {
      notes.push(lastDeletedNote);
      saveNotes();
      renderNotes();
      lastDeletedNote = null;
      hideNotification();
    }
  }
  function saveNotes() {
    try {
      localStorage.setItem("notes2", JSON.stringify(notes));
    } catch (err) {
      showNotification("Error saving notes!");
    }
  }
  function renderNotes() {
    let filtered = notes.filter(n => {
      const search = searchInput.value.toLowerCase();
      const tagFilter = tagFilterInput.value.toLowerCase();
      const matchesSearch = n.content.toLowerCase().includes(search) || (n.category && n.category.toLowerCase().includes(search));
      const matchesTags = tagFilter === "" || n.tags.some(tag => tag.toLowerCase().includes(tagFilter));
      return matchesSearch && matchesTags;
    });
    // Sort
    if (sortSelect.value === "pinned") {
      filtered.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.createdAt - a.createdAt);
    } else if (sortSelect.value === "newest") {
      filtered.sort((a, b) => b.createdAt - a.createdAt);
    } else {
      filtered.sort((a, b) => a.createdAt - b.createdAt);
    }
    // Clear & render
    notesContainer.innerHTML = "";
    filtered.forEach(note => {
      const noteEl = document.createElement("article");
      noteEl.className = "note" + (note.pinned ? " pinned" : "");
      noteEl.style.backgroundColor = note.backgroundColor;
      noteEl.style.color = note.color;
      noteEl.setAttribute("tabindex", "0");
      // Image
      if (note.image) {
        const img = document.createElement("img");
        img.src = note.image;
        img.className = "note-image";
        noteEl.appendChild(img);
      }
      // Content
      const p = document.createElement("div");
      p.className = "note-content";
      p.innerHTML = note.content;
      noteEl.appendChild(p);
      // Category
      if (note.category) {
        const span = document.createElement("span");
        span.className = "category";
        span.textContent = `Category: ${note.category}`;
        noteEl.appendChild(span);
      }
      // Tags
      if (note.tags && note.tags.length) {
        const tagSpan = document.createElement("span");
        tagSpan.className = "tags";
        tagSpan.textContent = `Tags: ${note.tags.join(", ")}`;
        noteEl.appendChild(tagSpan);
      }
      // Reminder
      if (note.reminder) {
        const bell = document.createElement("i");
        bell.className = "fa-solid fa-bell";
        bell.title = `Reminder set for ${note.reminder}`;
        noteEl.appendChild(bell);
        // Notification
        if (new Date(note.reminder) <= new Date()) {
          showNotification(`Reminder: ${note.content}`);
        }
      }
      // Actions
      const actions = document.createElement("div");
      actions.className = "actions";
      const pin = document.createElement("i");
      pin.className = "fa-solid fa-star";
      pin.title = note.pinned ? "Unpin note" : "Pin note";
      pin.style.opacity = note.pinned ? "1" : "0.5";
      pin.addEventListener("click", () => {
        note.pinned = !note.pinned;
        saveNotes();
        renderNotes();
      });
      actions.appendChild(pin);
      const edit = document.createElement("i");
      edit.className = "fa-solid fa-pencil";
      edit.title = "Edit note";
      edit.addEventListener("click", () => {
        noteText.innerHTML = note.content;
        categoryInput.value = note.category;
        tagsInput.value = note.tags.join(", ");
        reminderInput.value = note.reminder || "";
        editNoteId = note.id;
        noteText.focus();
      });
      actions.appendChild(edit);
      const del = document.createElement("i");
      del.className = "fa-solid fa-trash-can";
      del.title = "Delete note";
      del.addEventListener("click", () => deleteNote(note.id));
      actions.appendChild(del);
      noteEl.appendChild(actions);
      // Drag & drop
      noteEl.draggable = true;
      noteEl.addEventListener("dragstart", e => {
        e.dataTransfer.setData("text/plain", note.id);
      });
      noteEl.addEventListener("dragover", e => e.preventDefault());
      noteEl.addEventListener("drop", e => {
        e.preventDefault();
        const draggedId = Number(e.dataTransfer.getData("text/plain"));
        const draggedIdx = notes.findIndex(n => n.id === draggedId);
        const targetIdx = notes.findIndex(n => n.id === note.id);
        if (draggedIdx > -1 && targetIdx > -1 && draggedIdx !== targetIdx) {
          const [draggedNote] = notes.splice(draggedIdx, 1);
          notes.splice(targetIdx, 0, draggedNote);
          saveNotes();
          renderNotes();
        }
      });
      notesContainer.appendChild(noteEl);
    });
  }
  function showNotification(message, showUndo = false) {
    notification.textContent = message;
    if (showUndo) {
      const btn = document.createElement("button");
      btn.textContent = "Undo";
      btn.style.marginLeft = "0.5rem";
      btn.addEventListener("click", undoDelete);
      notification.appendChild(btn);
    }
    notification.style.display = "block";
    if (!showUndo) setTimeout(hideNotification, 4000);
  }
  function hideNotification() {
    notification.style.display = "none";
    notification.innerHTML = "";
  }
});
