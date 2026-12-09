export const homeMembers = ['REFA', 'NIKEN', 'ALIFFIA', 'NADYA', 'ALVIA', 'DIVA']

// Proyek yang ditampilkan di "Projects Highlight" (Home). Ganti/urutkan id sesuai selera.
// Id harus sama dengan id di public/data/projects.json — datanya diambil dari sana.
export const featuredProjectIds = ['er-wedding', 'kavo', 'dashboard-kepuasan-layanan-digital']

// Id harus sama dengan id di public/data/projects.json
export const homeProjects = [
  {
    id: 'dompit',
    title: 'DOMPIT',
    summary:
      'Aplikasi pencatatan keuangan berbasis web yang dirancang untuk membantu pengguna mengelola dan memantau kondisi keuangan secara terstruktur.',
    category: 'Fullstack Website',
    technologies: ['Laravel', 'MySQL'],
    members: ['ALIFFIA'],
  },
  {
    id: 'libverse-digital',
    title: 'LibVerse Digital – Aplikasi Manajemen Perpustakaan',
    summary:
      'Aplikasi manajemen perpustakaan berbasis Android yang dikembangkan untuk mempermudah pengelolaan koleksi buku dan transaksi peminjaman.',
    category: 'Android Development',
    technologies: ['Kotlin', 'Jetpack Compose', 'PHP Native', 'Retrofit & OkHttp', 'MySQL'],
    members: ['ALIFFIA'],
  },
  {
    id: 'dashboard-koreksi-kppn',
    title: 'Dashboard Monitoring Permohonan Koreksi Penerimaan Negara KPPN Khusus Penerimaan',
    summary:
      'Dashboard analitik yang dikembangkan untuk membantu monitoring dan analisis data permohonan koreksi penerimaan negara pada KPPN Khusus Penerimaan.',
    category: 'Data Analytics',
    technologies: ['Google Looker Studio', 'Pengolahan Data', 'Data Internal KPPN Khusus Penerimaan'],
    members: ['ALIFFIA'],
  },
  {
    id: 'si-ielh',
    title: 'Implementasi Sistem Informasi Indeks Ekosistem Lingkungan Hidup (SI IELH)',
    summary:
      'Sistem informasi berbasis web yang dikembangkan untuk mendukung proses monitoring, verifikasi, dan pelaporan Indeks Ekosistem Lingkungan Hidup pada Kementerian Lingkungan Hidup.',
    category: 'System Analysis',
    technologies: ['Analisis Kebutuhan Sistem', 'Analisis Proses Bisnis', 'UML', 'Use Case Diagram', 'Activity Diagram'],
    members: ['ALVIA'],
  },
  {
    id: 'kosan-mantan',
    title: 'Sistem Pemesanan Coffee Shop Kosan Mantan',
    summary:
      'Perancangan antarmuka sistem pemesanan coffee shop berbasis web yang bertujuan mempermudah pelanggan dalam melakukan pemesanan serta meningkatkan kenyamanan pengguna.',
    category: 'UI/UX Design',
    technologies: ['Figma', 'Balsamiq', 'User-Centered Design'],
    members: ['ALVIA'],
  },
  {
    id: 'er-wedding',
    title: 'ER Wedding – Sistem Pemesanan Wedding Organizer',
    summary:
      'Website pemesanan layanan wedding organizer yang dikembangkan untuk mempermudah pengguna dalam mengakses informasi dan layanan wedding organizer, sekaligus membantu UMKM R-Wedding mempromosikan dan mengelola penjualan melalui website e-booking yang berisi portofolio jasa dekorasi dan pemesanan langsung.',
    category: 'Fullstack Website',
    technologies: ['Laravel', 'Laravel Blade', 'HTML', 'CSS', 'JavaScript'],
    members: ['NIKEN', 'ALVIA'],
  },
  {
    id: 'sehatin',
    title: 'Sehatin - Sistem Informasi Pelayanan Kesehatan Klinik',
    summary:
      'Aplikasi berbasis website yang dikembangkan untuk membantu digitalisasi pelayanan klinik melalui fitur booking appointment, pengelolaan jadwal dokter, serta rekam medis elektronik (EMR).',
    category: 'Fullstack Website',
    technologies: ['Laravel', 'Laravel Blade', 'JavaScript', 'Vite', 'MySQL'],
    members: ['DIVA'],
  },
  {
    id: 'ecosave',
    title: 'EcoSave – Sistem Informasi Bank Sampah Digital Pondok Lestari',
    summary:
      'EcoSave merupakan sistem informasi berbasis website yang dikembangkan untuk mendukung digitalisasi pengelolaan Bank Sampah Pondok Lestari.',
    category: 'UI/UX Design',
    technologies: ['Laravel', 'Next.js', 'MySQL', 'Firebase Realtime Database', 'ESP32'],
    members: ['DIVA'],
  },
  {
    id: 'sakp-inagov',
    title: 'SAKP (INAGOV) – Sistem Akuntabilitas Kinerja Pemerintah',
    summary:
      'SAKP (INAGOV) merupakan rancangan sistem informasi berbasis web yang dikembangkan untuk mendukung digitalisasi dan integrasi pengelolaan akuntabilitas kinerja instansi pemerintah.',
    category: 'UI/UX Design',
    technologies: ['Figma', 'SRS', 'BPMN', 'User-Centered Design', 'Information Architecture'],
    members: ['DIVA'],
  },
  {
    id: 'kavo',
    title: 'KAVO',
    summary:
      'Prototype aplikasi mobile yang dirancang untuk mahasiswa dan dosen sebagai media sistem informasi pelaporan kerusakan fasilitas yang terjadi di lingkungan kampus yang terhubung dengan teknisi kampus untuk mempercepat penanganan laporan.',
    category: 'UI/UX Design',
    technologies: ['Figma'],
    members: ['NIKEN'],
  },
  {
    id: 'dashboard-kepuasan-layanan-digital',
    title: 'Dashboard Penilaian Kepuasan Pengguna Layanan Digital',
    summary:
      'Prototype dashboard dalam website Penilaian Kepuasan Pengguna Layanan Digital untuk membantu pemangku kepentingan dalam pemerintahan pusat memantau seberapa baik layanan digital yang diberikan oleh suatu instansi pusat maupun daerah.',
    category: 'UI/UX Design',
    technologies: ['Figma'],
    members: ['NIKEN'],
  },
  {
    id: 'e-layanan-magang-kominfo',
    title: 'E-Layanan Permohonan Magang dan Kegiatan Akademik Dinas Kominfo Kota Tangerang',
    summary:
      'Website layanan administrasi yang dikembangkan untuk mempermudah proses pengajuan permohonan magang dan kegiatan akademik di Dinas Komunikasi dan Informatika Kota Tangerang.',
    category: 'Fullstack Website',
    technologies: ['Laravel', 'CodeIgniter 4', 'Bootstrap 5', 'MySQL', 'AdminLTE 3'],
    members: ['REFA'],
  },
  {
    id: 'spk-rekomendasi-magang',
    title: 'Sistem Pendukung Keputusan Rekomendasi Tempat Magang Mahasiswa Sistem Informasi Telkom University Kampus Jakarta',
    summary:
      'Website sistem pendukung keputusan yang dikembangkan untuk membantu mahasiswa menentukan rekomendasi tempat magang berdasarkan nilai akademik dan kemampuan yang dimiliki.',
    category: 'Fullstack Website',
    technologies: ['Next.js', 'Supabase', 'PostgreSQL', 'Google Gemini API', 'Profile Matching'],
    members: ['REFA'],
  },
  {
    id: 'ggadgetstore',
    title: 'GGadgetStore',
    summary:
      'Website toko online yang dikembangkan untuk mempermudah proses penjualan dan pengelolaan produk gadget secara digital.',
    category: 'Fullstack Website',
    technologies: ['PHP', 'HTML', 'CSS', 'JavaScript', 'MySQL'],
    members: ['REFA'],
  },
]