// ============================================================================
// KONFIGURASI PUSAT SUPABASE: AUTENTIKASI & DATA GURU - SK MANTIN
// ============================================================================
const SUPABASE_URL = "https://sixzuvsudlaqcvcbxfay.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_3XOU28DbsPvHdHJ4fMGq5w_U_9cyFDn";

window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

window.SemanesSecurity = {
  escapeHtml(value) {
    if (value === null || value === undefined) return "";
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
      .replace(/`/g, "&#96;");
  },

  sanitizeUrl(url, allowRelative = true) {
    if (url === null || url === undefined) return "#";
    const raw = String(url).trim();
    if (!raw || raw === "#") return "#";
    if (allowRelative && (raw.startsWith("./") || raw.startsWith("../") || raw.startsWith("/"))) {
      return raw.startsWith("//") ? "#" : raw;
    }
    try {
      const parsed = new URL(raw, window.location.origin);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return raw;
      }
    } catch (e) {}
    return "#";
  },

  sanitizeImageUrl(url) {
    if (url === null || url === undefined) return "";
    const raw = String(url).trim();
    if (!raw) return "";
    if (/^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/i.test(raw)) {
      return raw;
    }
    try {
      const parsed = new URL(raw, window.location.origin);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return raw;
      }
    } catch (e) {}
    return "";
  },

  safeCsvCell(value) {
    const str = (value === null || value === undefined) ? "" : String(value);
    const neutralized = /^[=+\-@\t\r]/.test(str) ? "'" + str : str;
    return `"${neutralized.replace(/"/g, '""')}"`;
  },

  validateFile(file, { maxBytes = 10 * 1024 * 1024, imageOnly = false } = {}) {
    if (!file) return { valid: true };
    if (file.size > maxBytes) {
      const maxMb = Math.round(maxBytes / (1024 * 1024));
      return { valid: false, message: `Saiz fail "${file.name}" melebihi had ${maxMb}MB.` };
    }
    if (file.type && file.type.startsWith("image/")) {
      return { valid: true };
    }
    const allowedExt = imageOnly
      ? /\.(jpe?g|png|gif|webp|heic|heif)$/i
      : /\.(pdf|docx?|xlsx?|pptx?|jpe?g|png|gif|webp|heic|heif|txt|csv)$/i;
    if (!allowedExt.test(file.name || "")) {
      return { valid: false, message: `Jenis fail "${file.name}" tidak dibenarkan.` };
    }
    return { valid: true };
  },

  withAuthPayload(payload = {}) {
    const token = window.SemanesAuth ? window.SemanesAuth.getToken() : null;
    return Object.assign({}, payload, { token });
  },

  openFilePreviewModal(rawUrl, title = "Paparan Dokumen") {
    const safeUrl = this.sanitizeUrl(rawUrl, false);
    if (!safeUrl || safeUrl === "#") {
      alert("Pautan dokumen tidak sah atau tiada.");
      return;
    }

    let modal = document.getElementById("semanesFilePreviewModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "semanesFilePreviewModal";
      modal.style.cssText = "position:fixed;inset:0;background:rgba(15,23,42,0.82);backdrop-filter:blur(6px);z-index:9999;display:none;align-items:center;justify-content:center;padding:16px;";
      modal.innerHTML = `
        <div style="background:#ffffff;border-radius:16px;width:94vw;max-width:1050px;height:88vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 25px 50px -12px rgba(0,0,0,0.45);">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 18px;background:#0f172a;color:#ffffff;border-bottom:1px solid #1e293b;">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;">
              <i class="fas fa-file-alt" style="color:#38bdf8;"></i>
              <span id="semanesPreviewTitle" style="font-weight:700;font-size:0.95rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Paparan Dokumen</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
              <a id="semanesPreviewExternal" href="#" target="_blank" rel="noopener noreferrer" style="padding:6px 12px;border-radius:8px;background:#1e293b;color:#38bdf8;border:1px solid #334155;font-size:0.8rem;font-weight:700;text-decoration:none;display:inline-flex;align-items:center;gap:6px;">
                <i class="fas fa-external-link-alt"></i> Tab Baharu
              </a>
              <button type="button" id="semanesPreviewClose" style="background:none;border:none;color:#94a3b8;font-size:1.5rem;line-height:1;cursor:pointer;padding:2px 6px;">&times;</button>
            </div>
          </div>
          <div id="semanesPreviewBody" style="flex:1;background:#f1f5f9;display:flex;align-items:center;justify-content:center;overflow:auto;position:relative;"></div>
        </div>
      `;
      document.body.appendChild(modal);
      const closeModalFn = () => {
        modal.style.display = "none";
        document.getElementById("semanesPreviewBody").innerHTML = "";
      };
      document.getElementById("semanesPreviewClose").addEventListener("click", closeModalFn);
      modal.addEventListener("click", (e) => { if (e.target === modal) closeModalFn(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && modal.style.display === "flex") closeModalFn(); });
    }

    document.getElementById("semanesPreviewTitle").textContent = title || "Paparan Dokumen";
    document.getElementById("semanesPreviewExternal").href = safeUrl;

    const body = document.getElementById("semanesPreviewBody");
    body.innerHTML = "";

    const isDirectImage = /\.(jpe?g|png|gif|webp)(\?|$)/i.test(safeUrl) ||
      safeUrl.includes("drive.google.com/thumbnail") ||
      safeUrl.includes("lh3.googleusercontent.com/");

    if (isDirectImage) {
      const img = document.createElement("img");
      img.src = safeUrl;
      img.alt = title || "Pratonton Gambar";
      img.referrerPolicy = "no-referrer";
      img.style.cssText = "max-width:100%;max-height:100%;object-fit:contain;display:block;";
      body.appendChild(img);
    } else {
      let embedUrl = safeUrl;
      const idMatch = safeUrl.match(/[-\w]{25,}/);
      if (idMatch) {
        const fid = idMatch[0];
        if (safeUrl.includes("docs.google.com/document")) {
          embedUrl = `https://docs.google.com/document/d/${fid}/preview`;
        } else if (safeUrl.includes("docs.google.com/spreadsheets")) {
          embedUrl = `https://docs.google.com/spreadsheets/d/${fid}/preview`;
        } else if (safeUrl.includes("docs.google.com/presentation")) {
          embedUrl = `https://docs.google.com/presentation/d/${fid}/preview`;
        } else if (safeUrl.includes("drive.google.com")) {
          embedUrl = `https://drive.google.com/file/d/${fid}/preview`;
        }
      }

      const iframe = document.createElement("iframe");
      iframe.src = embedUrl;
      iframe.style.cssText = "width:100%;height:100%;border:none;background:#ffffff;";
      iframe.setAttribute("allow", "autoplay");
      body.appendChild(iframe);
    }

    modal.style.display = "flex";
  }
};

window.SemanesGuruPhoto = {
  _stream: null,
  _pendingDataUrl: null,

  _getKey(user) {
    const u = user || (window.SemanesAuth ? window.SemanesAuth.getUser() : null);
    if (!u) return "default";
    const raw = (u.id || u.username || u.nama || "default").toString().trim().toLowerCase().replace(/[^a-z0-9]/g, "_");
    return "guru_avatar_" + raw;
  },

  getPhoto(user = null) {
    const u = user || (window.SemanesAuth ? window.SemanesAuth.getUser() : null);
    try {
      const localPic = localStorage.getItem(this._getKey(u));
      if (localPic) {
        const safe = window.SemanesSecurity.sanitizeImageUrl(localPic);
        if (safe) return safe;
      }
    } catch (e) {}
    if (u && u.gambar) {
      return window.SemanesSecurity.sanitizeImageUrl(u.gambar);
    }
    return "";
  },

  initAvatars() {
    const u = window.SemanesAuth ? window.SemanesAuth.getUser() : null;
    if (!u) return;
    const photoUrl = this.getPhoto(u);

    const targets = document.querySelectorAll(".user-pill > i.fa-user-circle, .teacher-badge > i.fa-user-circle, .user-info-pill > i.fa-user-circle, [data-guru-avatar]");
    targets.forEach(el => {
      let btn = el.tagName === "BUTTON" ? el : null;
      if (!btn) {
        btn = document.createElement("button");
        btn.type = "button";
        btn.setAttribute("data-guru-avatar", "1");
        btn.title = "Klik untuk muat naik / ambil gambar profil";
        btn.style.cssText = "width:40px;height:40px;border-radius:50%;padding:0;border:2px solid rgba(16,185,129,0.55);background:#f1f5f9;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;overflow:hidden;flex-shrink:0;position:relative;box-shadow:0 2px 8px rgba(0,0,0,0.12);transition:transform 0.2s ease;";
        btn.addEventListener("mouseenter", () => { btn.style.transform = "scale(1.06)"; });
        btn.addEventListener("mouseleave", () => { btn.style.transform = "scale(1)"; });
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.openModal();
        });
        el.parentNode.replaceChild(btn, el);
      }

      if (photoUrl) {
        btn.innerHTML = `<img src="${window.SemanesSecurity.escapeHtml(photoUrl)}" alt="Foto Guru" referrerpolicy="no-referrer" style="width:100%;height:100%;object-fit:cover;display:block;">`;
      } else {
        btn.innerHTML = `<i class="fas fa-user-circle" style="font-size:1.55rem;color:#64748b;"></i>`;
      }
    });
  },

  openModal() {
    let modal = document.getElementById("semanesGuruPhotoModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "semanesGuruPhotoModal";
      modal.style.cssText = "position:fixed;inset:0;background:rgba(15,23,42,0.78);backdrop-filter:blur(6px);z-index:9998;display:none;align-items:center;justify-content:center;padding:16px;";
      modal.innerHTML = `
        <div style="background:#ffffff;color:#0f172a;border-radius:20px;width:95vw;max-width:440px;max-height:92vh;overflow-y:auto;padding:22px;box-shadow:0 25px 50px -12px rgba(0,0,0,0.45);font-family:'Plus Jakarta Sans',sans-serif;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #e2e8f0;">
            <div style="font-weight:800;font-size:1.05rem;display:flex;align-items:center;gap:8px;">
              <i class="fas fa-camera" style="color:#10b981;"></i> Gambar Profil Guru
            </div>
            <button type="button" id="sgpCloseBtn" style="background:none;border:none;font-size:1.5rem;color:#64748b;cursor:pointer;line-height:1;">&times;</button>
          </div>
          <div style="text-align:center;margin-bottom:16px;">
            <div id="sgpPreviewCircle" style="width:120px;height:120px;border-radius:50%;margin:0 auto 10px;border:3px solid #10b981;background:#f8fafc;display:flex;align-items:center;justify-content:center;overflow:hidden;box-shadow:0 6px 18px rgba(16,185,129,0.2);"></div>
            <div id="sgpTeacherName" style="font-weight:700;font-size:0.92rem;color:#0f172a;"></div>
            <div style="font-size:0.76rem;color:#64748b;margin-top:2px;">Anda boleh muat naik gambar, ambil foto kamera, atau kekalkan gambar sedia ada.</div>
          </div>
          <div id="sgpCameraWrap" style="display:none;margin-bottom:14px;background:#0f172a;border-radius:12px;overflow:hidden;text-align:center;">
            <video id="sgpVideo" autoplay playsinline style="width:100%;max-height:240px;object-fit:cover;display:block;"></video>
            <div style="padding:10px;display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">
              <button type="button" id="sgpCaptureBtn" style="padding:8px 14px;border-radius:8px;border:none;background:#10b981;color:#fff;font-weight:700;font-size:0.82rem;cursor:pointer;"><i class="fas fa-circle-dot"></i> Tangkap Gambar</button>
              <button type="button" id="sgpStopCamBtn" style="padding:8px 14px;border-radius:8px;border:none;background:#334155;color:#fff;font-weight:600;font-size:0.82rem;cursor:pointer;">Tutup Kamera</button>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;">
            <label style="padding:10px;border-radius:10px;background:#f1f5f9;border:1px solid #cbd5e1;color:#0f172a;font-weight:700;font-size:0.82rem;cursor:pointer;text-align:center;display:flex;align-items:center;justify-content:center;gap:6px;">
              <i class="fas fa-folder-open" style="color:#0284c7;"></i> Pilih Gambar
              <input type="file" id="sgpFileInput" accept="image/*" style="display:none;">
            </label>
            <button type="button" id="sgpStartCamBtn" style="padding:10px;border-radius:10px;background:#ecfdf5;border:1px solid #10b981;color:#065f46;font-weight:700;font-size:0.82rem;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;">
              <i class="fas fa-camera"></i> Guna Kamera
            </button>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;border-top:1px solid #e2e8f0;padding-top:12px;">
            <button type="button" id="sgpClearBtn" style="padding:8px 12px;border-radius:8px;border:1px solid #fecaca;background:#fef2f2;color:#b91c1c;font-weight:700;font-size:0.8rem;cursor:pointer;">Padam Gambar</button>
            <div style="display:flex;gap:8px;">
              <button type="button" id="sgpKeepBtn" style="padding:8px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#475569;font-weight:700;font-size:0.82rem;cursor:pointer;">Kekalkan / Tutup</button>
              <button type="button" id="sgpSaveBtn" style="padding:8px 16px;border-radius:8px;border:none;background:#10b981;color:#ffffff;font-weight:700;font-size:0.82rem;cursor:pointer;"><i class="fas fa-save"></i> Simpan</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      document.getElementById("sgpCloseBtn").addEventListener("click", () => this.closeModal());
      document.getElementById("sgpKeepBtn").addEventListener("click", () => this.closeModal());
      modal.addEventListener("click", (e) => { if (e.target === modal) this.closeModal(); });

      document.getElementById("sgpFileInput").addEventListener("change", (e) => this._handleFile(e));
      document.getElementById("sgpStartCamBtn").addEventListener("click", () => this._startCamera());
      document.getElementById("sgpStopCamBtn").addEventListener("click", () => this._stopCamera());
      document.getElementById("sgpCaptureBtn").addEventListener("click", () => this._captureCamera());
      document.getElementById("sgpClearBtn").addEventListener("click", () => this._clearPhoto());
      document.getElementById("sgpSaveBtn").addEventListener("click", () => this._savePhoto());
    }

    const u = window.SemanesAuth ? window.SemanesAuth.getUser() : null;
    document.getElementById("sgpTeacherName").textContent = (u && u.nama) ? u.nama : "Guru SK Mantin";
    const current = this.getPhoto(u);
    this._pendingDataUrl = current || null;
    this._renderPreview(this._pendingDataUrl);
    modal.style.display = "flex";
  },

  closeModal() {
    this._stopCamera();
    const modal = document.getElementById("semanesGuruPhotoModal");
    if (modal) modal.style.display = "none";
  },

  _renderPreview(url) {
    const box = document.getElementById("sgpPreviewCircle");
    if (!box) return;
    if (url) {
      box.innerHTML = `<img src="${window.SemanesSecurity.escapeHtml(url)}" alt="Pratonton" referrerpolicy="no-referrer" style="width:100%;height:100%;object-fit:cover;display:block;">`;
    } else {
      box.innerHTML = `<i class="fas fa-user-circle" style="font-size:4.2rem;color:#cbd5e1;"></i>`;
    }
  },

  _handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    const check = window.SemanesSecurity.validateFile(file, { maxBytes: 5 * 1024 * 1024, imageOnly: true });
    if (!check.valid) { alert(check.message); return; }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const size = 320;
        const canvas = document.createElement("canvas");
        canvas.width = size; canvas.height = size;
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        canvas.getContext("2d").drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        this._pendingDataUrl = canvas.toDataURL("image/jpeg", 0.82);
        this._renderPreview(this._pendingDataUrl);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  },

  async _startCamera() {
    const wrap = document.getElementById("sgpCameraWrap");
    const video = document.getElementById("sgpVideo");
    wrap.style.display = "block";
    try {
      this._stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
      video.srcObject = this._stream;
    } catch (err) {
      wrap.style.display = "none";
      alert("Gagal mengakses kamera: " + err.message);
    }
  },

  _captureCamera() {
    const video = document.getElementById("sgpVideo");
    const size = 320;
    const canvas = document.createElement("canvas");
    canvas.width = size; canvas.height = size;
    const minDim = Math.min(video.videoWidth, video.videoHeight);
    const sx = (video.videoWidth - minDim) / 2;
    const sy = (video.videoHeight - minDim) / 2;
    canvas.getContext("2d").drawImage(video, sx, sy, minDim, minDim, 0, 0, size, size);
    this._pendingDataUrl = canvas.toDataURL("image/jpeg", 0.82);
    this._renderPreview(this._pendingDataUrl);
    this._stopCamera();
  },

  _stopCamera() {
    const wrap = document.getElementById("sgpCameraWrap");
    if (wrap) wrap.style.display = "none";
    if (this._stream) {
      this._stream.getTracks().forEach(t => t.stop());
      this._stream = null;
    }
  },

  _clearPhoto() {
    this._pendingDataUrl = "";
    this._renderPreview("");
  },

  async _savePhoto() {
    const u = window.SemanesAuth ? window.SemanesAuth.getUser() : null;
    const key = this._getKey(u);
    try {
      if (this._pendingDataUrl) {
        localStorage.setItem(key, this._pendingDataUrl);
      } else {
        localStorage.removeItem(key);
      }
    } catch (e) {}

    if (u) {
      u.gambar = this._pendingDataUrl || "";
      const token = window.SemanesAuth.getToken();
      if (token) {
        const isRem = !!localStorage.getItem("semanes_token");
        window.SemanesAuth.saveSession(token, u, isRem);
        try {
          await window.supabaseClient.rpc("kemaskini_gambar_guru", {
            p_token: token,
            p_gambar: this._pendingDataUrl || ""
          });
        } catch (e) {}
      }
    }
    this.initAvatars();
    this.closeModal();
  }
};

document.addEventListener("DOMContentLoaded", () => {
  if (!document.getElementById("semanesMobileOptimizeStyle")) {
    const style = document.createElement("style");
    style.id = "semanesMobileOptimizeStyle";
    style.textContent = `
      @media screen and (max-width: 768px) {
        html, body { overflow-x: hidden; }
        body { padding: 12px 10px !important; }
        .container { padding: 0 2px !important; max-width: 100% !important; }
        .top-nav, .top-bar, .table-top-bar, .header-flex, .supabase-guru-header, .control-panel {
          flex-wrap: wrap !important;
          gap: 10px !important;
        }
        .user-pill, .user-info-pill, .teacher-badge {
          max-width: 100%;
          flex-wrap: wrap !important;
          gap: 8px !important;
          font-size: 0.84rem !important;
          padding: 6px 10px !important;
        }
        .header-title { font-size: 1.35rem !important; line-height: 1.25 !important; }
        .tabs-nav, .db-tabs-bar {
          display: flex !important;
          flex-wrap: nowrap !important;
          overflow-x: auto !important;
          -webkit-overflow-scrolling: touch !important;
          gap: 6px !important;
          padding-bottom: 6px !important;
        }
        .tab-btn, .db-tab-btn, .teras-tab-btn {
          flex: 0 0 auto !important;
          white-space: nowrap !important;
          font-size: 0.8rem !important;
          padding: 8px 12px !important;
        }
        .filter-wrapper, .selector-group {
          flex-direction: column !important;
          align-items: stretch !important;
          gap: 8px !important;
          width: 100% !important;
        }
        .filter-select, .search-box, .form-select {
          width: 100% !important;
          min-width: 0 !important;
          max-width: 100% !important;
        }
        .table-container, .table-scroll-container {
          overflow-x: auto !important;
          -webkit-overflow-scrolling: touch !important;
          width: 100% !important;
        }
        .admin-table th, .admin-table td, .custom-table th, .custom-table td {
          font-size: 0.78rem !important;
          padding: 8px 10px !important;
        }
        .modal-box {
          width: 95vw !important;
          max-width: 95vw !important;
          max-height: 92vh !important;
          padding: 16px !important;
          border-radius: 16px !important;
        }
        .modal-title { font-size: 1rem !important; }
        .form-grid, .guru-form-grid, .stats-grid, .columns-grid-container {
          grid-template-columns: 1fr !important;
        }
        .form-actions {
          flex-wrap: wrap !important;
          justify-content: stretch !important;
        }
        .form-actions > button {
          flex: 1 1 auto !important;
          justify-content: center !important;
        }
      }
      @media screen and (max-width: 520px) {
        .report-images { grid-template-columns: 1fr !important; }
        .koko-grid { grid-template-columns: 1fr !important; }
        .cards-grid, .student-grid, .dashboard-grid {
          grid-template-columns: 1fr !important;
        }
      }
    `;
    document.head.appendChild(style);
  }
  if (window.SemanesGuruPhoto) {
    window.SemanesGuruPhoto.initAvatars();
  }
});

window.SemanesAuth = {
  getToken() {
    return sessionStorage.getItem("semanes_token") || localStorage.getItem("semanes_token") || null;
  },

  getUser() {
    try {
      const raw = sessionStorage.getItem("semanes_user") || localStorage.getItem("semanes_user");
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  },

  isGPI(user = null) {
    const u = user || this.getUser();
    if (!u || !u.jawatan) return false;
    return u.jawatan.toString().toLowerCase().includes("guru pendidikan islam");
  },

  saveSession(token, user, remember = false) {
    sessionStorage.setItem("semanes_token", token);
    sessionStorage.setItem("semanes_user", JSON.stringify(user));
    localStorage.removeItem("semanes_remembered_user");
    if (remember) {
      localStorage.setItem("semanes_token", token);
      localStorage.setItem("semanes_user", JSON.stringify(user));
    } else {
      localStorage.removeItem("semanes_token");
      localStorage.removeItem("semanes_user");
    }
  },

  clearSession() {
    const clearPrefixed = (storage) => {
      try {
        const keys = [];
        for (let i = 0; i < storage.length; i++) {
          const k = storage.key(i);
          if (k && (k.startsWith("semanes_") || k.startsWith("trec_"))) {
            keys.push(k);
          }
        }
        keys.forEach(k => storage.removeItem(k));
      } catch (e) {}
    };
    clearPrefixed(sessionStorage);
    clearPrefixed(localStorage);
  },

  async login(username, password, remember = false) {
    const { data, error } = await window.supabaseClient.rpc("login_akaun", {
      p_username: username,
      p_password: password,
      p_remember: remember
    });
    if (error) throw error;
    if (data && data.success) {
      this.saveSession(data.token, data.user, remember);
    }
    return data;
  },

  async verify(requireAdmin = false, loginPath = "./login.html") {
    const token = this.getToken();
    if (!token) {
      this.clearSession();
      window.location.href = loginPath;
      return null;
    }
    try {
      const { data, error } = await window.supabaseClient.rpc("semak_sesi", { p_token: token });
      if (error || !data || !data.valid || !data.user) {
        this.clearSession();
        window.location.href = loginPath;
        return null;
      }
      const isRemembered = !!localStorage.getItem("semanes_token");
      this.saveSession(token, data.user, isRemembered);
      if (window.SemanesGuruPhoto) window.SemanesGuruPhoto.initAvatars();

      if (requireAdmin && (!data.user.peranan || data.user.peranan.toLowerCase() !== "admin")) {
        alert("Akses dinafikan! Halaman ini dikhaskan untuk Admin sahaja.");
        window.location.href = loginPath;
        return null;
      }
      return data.user;
    } catch (e) {
      console.warn("Gagal mengesahkan sesi dengan pelayan:", e);
      this.clearSession();
      window.location.href = loginPath;
      return null;
    }
  },

  async logout(loginPath = "./login.html") {
    const token = this.getToken();
    if (token) {
      try {
        await window.supabaseClient.rpc("logout_akaun", { p_token: token });
      } catch (e) {}
    }
    this.clearSession();
    window.location.href = loginPath;
  }
};

window.SemanesGuru = {
  _cache: null,

  async getGuruList(forceRefresh = false) {
    if (this._cache && !forceRefresh) return this._cache;
    const { data, error } = await window.supabaseClient
      .from("v_data_guru")
      .select("*")
      .order("nama_guru", { ascending: true });
    if (error) throw error;
    this._cache = data || [];
    return this._cache;
  },

  async getGuruNames(forceRefresh = false) {
    const list = await this.getGuruList(forceRefresh);
    return list.map(g => g.nama_guru).filter(Boolean);
  },

  async getGuruTasmikNames(forceRefresh = false) {
    const list = await this.getGuruList(forceRefresh);
    return list
      .filter(g => (g.jawatan || "").toLowerCase().includes("guru pendidikan islam"))
      .map(g => g.nama_guru)
      .filter(Boolean);
  },

  async getGuruUnitMapping(forceRefresh = false) {
    const list = await this.getGuruList(forceRefresh);
    const mapping = {};
    list.forEach(g => {
      [g.uniform, g.persatuan, g.sukan, g.rumah_sukan].forEach(u => {
        const unit = (u || "").trim();
        if (unit) {
          if (!mapping[unit]) mapping[unit] = [];
          if (!mapping[unit].includes(g.nama_guru)) mapping[unit].push(g.nama_guru);
        }
      });
    });
    return mapping;
  }
};
