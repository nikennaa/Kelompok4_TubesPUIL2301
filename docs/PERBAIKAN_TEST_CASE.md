# Perbaikan Test Case yang Fail

Dokumen ini mencatat test case yang **Fail** pada pengujian, penyebabnya di kode, perbaikan yang
dilakukan, dan **cara mengecek ulang secara manual**.

- Tanggal perbaikan: 22 Desember 2026
- Penguji test case: Diva
- Total: 12 test case (Batch 1 = 6, Batch 2 = 6)

---

## Persiapan sebelum mengecek

1. Jalankan aplikasi:
   ```
   npm run dev
   ```
   Buka alamat yang muncul di terminal (mis. `http://localhost:5173`).
2. Untuk test case bertanda **[perlu mock]**, respons MockAPI harus dipalsukan **hanya di browser
   sendiri** supaya data asli di MockAPI tidak berubah. Caranya dengan **Override content** di
   Chrome DevTools:
   1. Buka halaman terkait → tekan **F12** → tab **Network** → refresh (**F5**).
   2. Klik kanan request `members` atau `projects` → **Override content**.
   3. Saat pertama kali, Chrome meminta folder penyimpanan override → pilih folder kosong → **Allow**.
   4. Ubah isi JSON sesuai skenario → simpan (**Ctrl + S**) → refresh halaman.
   5. Untuk mensimulasikan **GET gagal (HTTP 500)**, pakai **Network request blocking**: tekan
      Ctrl + Shift + P di DevTools → ketik "Show Network request blocking" → centang **Enable
      network request blocking** → tambahkan pola, mis. `*mockapi.io*/members`. Request yang
      diblokir gagal, sama seperti server error, sehingga aplikasi masuk ke status error.
   6. **Setelah selesai**, matikan override: tab **Sources → Overrides** → hapus centang
      **Enable Local Overrides**, dan hapus pola di Network request blocking.
3. Jangan mengetes skenario hapus atau edit memakai data asli. Bila perlu, buat data uji dulu,
   lalu hapus setelah selesai.

---

## Batch 1

### 1. TC.LND.001.004: Jumlah anggota saat API mengembalikan 0 anggota

| | |
|---|---|
| **Gejala** | Saat `/members` mengembalikan `[]`, hero tetap menulis "beranggotakan **enam** mahasiswa". |
| **Penyebab** | `TeamIdentity.vue` memakai angka cadangan "enam" ketika jumlah anggota 0. |
| **Perbaikan** | Jumlah anggota mengikuti status data: `empty` → **"nol"**, `success` → jumlah dalam kata (mis. "enam"), sedang memuat/error → **"beberapa"** (tidak menebak angka). |
| **File** | `src/components/home/TeamIdentity.vue` |

**Cara cek [perlu mock]:**
1. Buka `/home`, override request `members` dengan isi `[]`, lalu refresh.
2. ✅ Teks hero: *"Kelompok 4 merupakan tim kolaboratif beranggotakan **nol** mahasiswa…"*
3. Tanpa override (data normal): ✅ tertulis *"…beranggotakan **enam** mahasiswa…"*

---

### 2. TC.ABT.003.001: Avatar GitHub di kartu anggota

| | |
|---|---|
| **Gejala** | Elemen foto anggota tidak ditemukan dan `src` tidak sama dengan `avatar_url`. |
| **Penyebab** | (1) Bila gambar gagal dimuat, `<img>` dihapus dari DOM. (2) Alamat avatar diubah dengan tambahan `?s=600`, sehingga berbeda dari `avatar_url` GitHub. |
| **Perbaikan** | `<img class="member-avatar">` tetap ada di DOM (hanya disembunyikan bila gagal dimuat, lalu tampil huruf inisial). `src` memakai `avatar_url` dari GitHub **apa adanya**. |
| **File** | `src/components/team/MemberCard.vue`, `src/services/githubApi.js` |

**Cara cek:**
1. Buka `/about`, tunggu profil GitHub termuat.
2. Klik kanan foto anggota pertama → **Inspect**.
3. ✅ Ada `<img class="member-avatar" src="https://avatars.githubusercontent.com/u/…?v=4">`, tanpa `s=600`.
4. ✅ Nama dan bio kartu mengikuti profil GitHub (mis. "Alvia Ulan Dari", bukan "ALVIA").

---

### 3. TC.CNT.002.003: Link berskema berbahaya (`javascript:`) di LinkedIn

| | |
|---|---|
| **Gejala** | `linkedin: "javascript:alert(1)"` tetap dirender sebagai tombol LinkedIn. |
| **Penyebab** | `Contact.vue` hanya memeriksa link `!== ''` dan `!== '#'`, tanpa memeriksa protokol. |
| **Perbaikan** | Helper baru `toSafeUrl()` dan `toMailto()`: hanya `http://`/`https://` dan email valid yang dipakai. `javascript:`, `data:`, `vbscript:`, dan teks bukan URL ditolak, sehingga tombolnya tidak tampil. Link tanpa skema (mis. `linkedin.com/in/nama`) dilengkapi jadi `https://…`. Helper ini juga dipakai untuk link repo/demo di Detail Proyek. |
| **File** | `src/utils/safeLink.js` (baru), `src/views/Contact.vue`, `src/views/ProjectDetail.vue` |

**Cara cek [perlu mock]:**
1. Buka `/contact`, override request `members`: ubah `"linkedin"` salah satu anggota jadi
   `"javascript:alert(1)"`, lalu refresh.
2. ✅ Tombol **LinkedIn** anggota itu **tidak muncul**, sedangkan GitHub dan Email tetap ada.
3. Tanpa override: ✅ klik LinkedIn **Aliffia** membuka `https://linkedin.com/in/aliffiahumaira/`
   (dulu link ini rusak karena tidak diawali `https://`).

---

### 4. TC.SHW.002.005: Pencarian kata yang hanya ada di teknologi ("Kotlin")

| | |
|---|---|
| **Gejala** | Mencari "Kotlin" tidak menemukan proyek. |
| **Penyebab** | `useProjectFilter.js` hanya mencocokkan `title` dan `summary`. |
| **Perbaikan** | Pencarian mencocokkan **judul, ringkasan, kategori, dan teknologi**. Placeholder kolom diganti jadi *"Cari judul proyek atau teknologi..."*. |
| **File** | `src/composables/useProjectFilter.js`, `src/views/ProjectShowcase.vue` |

**Cara cek:**
1. Buka `/project`, ketik `Kotlin` di kolom pencarian.
2. ✅ Muncul **1 project(s) found**, yaitu *LibVerse Digital*.

---

### 5. Filter Kontributor: membuka `/project` secara langsung

| | |
|---|---|
| **Gejala** | Bila `/project` dibuka langsung (tanpa lewat Home/About), dropdown kontributor hanya berisi "All members". |
| **Penyebab** | `ProjectShowcase.vue` tidak memanggil `membersStore.fetchMembers()`. |
| **Perbaikan** | Showcase ikut memuat data anggota saat halaman dibuka. |
| **File** | `src/views/ProjectShowcase.vue` |

**Cara cek:**
1. Tempel `http://localhost:5173/project` langsung di address bar → **Ctrl + Shift + R**.
2. Klik dropdown **All members**.
3. ✅ Ada **7 opsi**: All members + 6 anggota.

---

### 6. Filter Kontributor: `memberIds` bertipe string (`["2"]`)

| | |
|---|---|
| **Gejala** | Proyek dengan `memberIds: ["2"]` tidak muncul saat filter anggota id 2 dipilih. |
| **Penyebab** | `"2"` (string) dibandingkan dengan `2` (angka) memakai `includes`, sehingga tidak pernah cocok. |
| **Perbaikan** | `memberIds` dan `contributions[].memberId` selalu diubah menjadi angka saat data diambil dari API, dan filter membandingkan sebagai angka. |
| **File** | `src/services/projectsApi.js`, `src/composables/useProjectFilter.js` |

**Cara cek [perlu mock]:**
1. Buka `/project`, override request `projects`: pada proyek **KAVO** ubah `"memberIds": [2]` menjadi
   `"memberIds": ["2"]`, lalu refresh.
2. Pilih **Niken Citra Suhisman** di dropdown kontributor.
3. ✅ **KAVO tetap muncul** (total 3 proyek: ER Wedding, KAVO, Dashboard Penilaian Kepuasan…).

---

## Batch 2

### 7. TC.KAG.005.004: Link GitHub dan LinkedIn tidak valid ("bukan-url")

| | |
|---|---|
| **Gejala** | Input "bukan-url" dianggap valid (`checkValidity()` = true). |
| **Penyebab** | Kedua field memakai `type="text"`. |
| **Perbaikan** | Field **Link GitHub** dan **LinkedIn** memakai `type="url"`, sehingga browser menolak teks bukan URL. Validasi tambahan di JavaScript tetap menolak skema berbahaya (mis. `javascript:alert(1)`, yang lolos `type="url"`). Saat form edit dibuka, link lama dirapikan (`linkedin.com/…` → `https://linkedin.com/…`, `#` → kosong) supaya data lama tetap bisa disimpan. |
| **File** | `src/views/MemberForm.vue` |

**Cara cek:**
1. Buka `/about/kelola/tambah`.
2. Isi **Nama** dan **Peran**, lalu isi **Link GitHub** = `bukan-url` dan **LinkedIn** = `bukan-url` → klik **Tambah Anggota**.
3. ✅ Browser menampilkan pesan bahwa URL tidak valid, dan form **tidak terkirim**.
4. Cek lewat Console (F12 → Console):
   ```js
   document.querySelector('input[placeholder="https://github.com/username"]').checkValidity()
   ```
   ✅ Hasilnya `false`.
5. Ganti LinkedIn jadi `javascript:alert(1)`, isi GitHub dengan URL benar → Tambah Anggota.
   ✅ Muncul pesan *"LinkedIn tidak valid…"* dan data **tidak tersimpan**.
6. Klik **Batal** setelah selesai.

---

### 8. TC.KAG.006.008: Form tambah anggota saat GET /members gagal (HTTP 500)

| | |
|---|---|
| **Gejala** | Form tambah tertutup oleh pesan error bila GET `/members` gagal. |
| **Penyebab** | Status loading/error data anggota juga menahan form **tambah**, padahal form tambah tidak membutuhkan daftar anggota. |
| **Perbaikan** | Status loading/error hanya menahan form **edit**. Form **tambah** selalu tampil. Bila setelah itu anggota berhasil ditambah, halaman Kelola Anggota mengambil ulang daftar dari server. |
| **File** | `src/views/MemberForm.vue`, `src/stores/members.js` |

**Cara cek [perlu mock]:**
1. Blokir request `*mockapi.io*/members` (Network request blocking, lihat Persiapan).
2. Buka `/about/kelola/tambah` → refresh.
3. ✅ **Form tambah anggota tetap tampil**, bukan pesan "Gagal memuat data anggota".
4. Sebagai pembanding, buka `/about/kelola/1/edit`: ✅ form edit menampilkan pesan error (wajar,
   karena data yang mau diedit tidak bisa diambil).
5. Hapus pola blokir setelah selesai.

---

### 9. TC.KPR.005.006: Teknologi duplikat ("Vue.js, Vue.js")

| | |
|---|---|
| **Gejala** | Payload menyimpan `["Vue.js", "Vue.js"]`. |
| **Penyebab** | Teks dipecah dengan koma tanpa membuang duplikat. |
| **Perbaikan** | Helper baru `splitUnique()` membuang duplikat **tanpa membedakan huruf besar/kecil** dan merapikan spasi: `"Vue.js, Vue.js, vue.js , Laravel"` → `["Vue.js", "Laravel"]`. Dipakai juga untuk **Keahlian** di form anggota. |
| **File** | `src/utils/list.js` (baru), `src/views/ProjectEdit.vue`, `src/views/MemberForm.vue` |

**Cara cek:**
1. Buka `/project/kelola/tambah`.
2. Isi Judul `ZZ Uji`, Kategori `UI/UX Design`, Teknologi `Vue.js, Vue.js`, centang satu anggota.
3. F12 → **Network** → klik **Tambah Proyek** → klik request `projects` (method POST) → tab **Payload**.
4. ✅ `technologies: ["Vue.js"]`.
5. **Hapus proyek uji ini** di `/project/kelola` setelah selesai.

---

### 10. TC.KPR.006.007: Form tambah proyek saat GET /projects gagal (HTTP 500)

| | |
|---|---|
| **Gejala** | Form tambah diblokir dengan "Failed to load project" bila GET `/projects` gagal. |
| **Penyebab** | Sama dengan no. 8: status loading/error daftar proyek ikut menahan form **tambah**. |
| **Perbaikan** | Status loading/error hanya menahan form **edit**. Form **tambah** selalu tampil. |
| **File** | `src/views/ProjectEdit.vue`, `src/stores/projects.js` |

**Cara cek [perlu mock]:**
1. Blokir request `*mockapi.io*/projects`.
2. Buka `/project/kelola/tambah` → refresh.
3. ✅ **Form tambah proyek tetap tampil**, tanpa alert "Failed to load project".
4. Hapus pola blokir setelah selesai.

---

### 11. TC.NAV.003.004: Escape menutup menu mobile

| | |
|---|---|
| **Gejala** | Menu mobile tetap terbuka setelah menekan Escape (`aria-expanded` tetap `true`). |
| **Penyebab** | `Navbar.vue` tidak menangani tombol keyboard. |
| **Perbaikan** | Saat menu terbuka, tombol **Escape** menutup menu (`aria-expanded="false"`) dan fokus kembali ke tombol menu. Menu juga otomatis tertutup saat pindah halaman (termasuk tombol Back browser). |
| **File** | `src/components/app/Navbar.vue` |

**Cara cek:**
1. F12 → klik ikon **Toggle device toolbar** (Ctrl + Shift + M) → ukuran **375 × 800**.
2. Klik tombol menu (ikon ☰) → menu terbuka.
3. Tekan **Escape**.
4. ✅ Menu tertutup. Di tab **Elements**, tombol `.mobile-menu` memiliki `aria-expanded="false"`.

---

### 12. TC.NAV.005.004: Judul tab mengikuti `meta.title`

| | |
|---|---|
| **Gejala** | Judul tab selalu "Kelompok 4 — Portfolio Tim" di semua halaman. |
| **Penyebab** | `meta.title` ada di router, tetapi tidak dipakai untuk mengubah `document.title`. |
| **Perbaikan** | `router.afterEach` mengisi `document.title` = **`<meta.title> \| Kelompok 4 — Portfolio Tim`**. Semua rute sekarang punya `meta.title` (Home, About Team, Projects Showcase, Detail Proyek, Kelola/Tambah/Edit Proyek, Kelola/Tambah/Edit Anggota, Contact). |
| **File** | `src/router/index.js` |

**Cara cek:**
1. Buka `/project`: ✅ judul tab **"Projects Showcase | Kelompok 4 — Portfolio Tim"**.
2. Buka `/contact`: ✅ judul tab **"Contact | Kelompok 4 — Portfolio Tim"**.
3. Bisa juga lewat Console: `document.title`.

> Catatan: bila test case mengharuskan judul tab **sama persis** dengan `meta.title` (hanya
> "Projects Showcase"), cukup ubah baris `document.title = …` di `src/router/index.js`.

---

## Ringkasan file yang berubah

| File | Perubahan |
|---|---|
| `src/utils/safeLink.js` (baru) | Validasi link http(s) dan email |
| `src/utils/list.js` (baru) | Pecah teks berkoma tanpa duplikat |
| `src/components/home/TeamIdentity.vue` | Jumlah anggota "nol" / "beberapa" |
| `src/components/team/MemberCard.vue` | `<img>` avatar selalu ada di DOM |
| `src/services/githubApi.js` | `avatarUrl` = `avatar_url` apa adanya |
| `src/services/projectsApi.js` | `memberIds` dan `contributions.memberId` jadi angka |
| `src/composables/useProjectFilter.js` | Cari di teknologi/kategori, filter anggota pakai angka |
| `src/views/ProjectShowcase.vue` | Muat data anggota, placeholder pencarian |
| `src/views/Contact.vue` | Link kontak lewat `toSafeUrl`/`toMailto` |
| `src/views/ProjectDetail.vue` | Link repo/demo lewat `toSafeUrl` |
| `src/views/MemberForm.vue` | `type="url"`, validasi link, form tambah tidak tertahan error, keahlian unik |
| `src/views/ProjectEdit.vue` | Form tambah tidak tertahan error, teknologi unik |
| `src/stores/members.js`, `src/stores/projects.js` | Tambah data saat daftar gagal dimuat |
| `src/components/app/Navbar.vue` | Escape menutup menu mobile |
| `src/router/index.js` | `meta.title` semua rute + `document.title` |
