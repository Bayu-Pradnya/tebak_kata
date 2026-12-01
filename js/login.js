// ====== LOGIKA LOGIN (simulasi, tanpa server) ======
// Akun percobaan. Ganti "1" dengan username/password yang diinginkan.
const USERNAME_BENAR = "1";
const PASSWORD_BENAR = "1";

// Fungsi ini dijalankan setiap kali tombol "Masuk dan main" ditekan
// (atau saat menekan Enter di dalam form).
function login() {
  // Langkah 1: ambil kotak username, password, dan pilihan level dari halaman
  const username = document.getElementById("username");
  const password = document.getElementById("password");
  const level = document.querySelector('input[name="level"]:checked');

  // Langkah 2: cocokkan isinya dengan akun di atas
  if (username.value === USERNAME_BENAR && password.value === PASSWORD_BENAR) {
    // 2a. Cocok -> simpan nama pemain & level, lalu pindah ke halaman game
    //     (data disimpan di sessionStorage supaya bisa dibaca game.html)
    sessionStorage.setItem("tk_username", username.value);
    sessionStorage.setItem("tk_level", level.value);
    window.location.href = "game.html";
  } else {
    // 2b. Tidak cocok -> beri tahu pengguna
    alert("Login gagal");
  }
}

// Hubungkan fungsi login() dengan form.
// preventDefault() mencegah halaman ter-reload saat form dikirim.
document.getElementById("form-login").addEventListener("submit", function (e) {
  e.preventDefault();
  login();
});
