// ============================================================================
// KONFIGURASI PUSAT SUPABASE: AUTENTIKASI & DATA GURU - SK MANTIN
// ============================================================================
const SUPABASE_URL = "https://sixzuvsudlaqcvcbxfay.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_3XOU28DbsPvHdHJ4fMGq5w_U_9cyFDn";

window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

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
    sessionStorage.removeItem("semanes_token");
    sessionStorage.removeItem("semanes_user");
    localStorage.removeItem("semanes_token");
    localStorage.removeItem("semanes_user");
    localStorage.removeItem("semanes_remembered_user");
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
      if (error || !data || !data.valid) {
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
      return this.getUser();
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
