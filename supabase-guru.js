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
