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
