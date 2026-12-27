(() => {
  const phone = document.querySelector('input[name="telefone"]');
  if (!phone) return;

  const validatePhone = () => {
    const value = phone.value.trim();
    const digits = value.replace(/\D/g, "");
    const valid = value === "" || (digits.length >= 10 && digits.length <= 13);
    phone.setCustomValidity(valid ? "" : "Informe um telefone com DDD e de 10 a 13 números.");
    phone.setAttribute("aria-invalid", String(value !== "" && !valid));
  };

  phone.addEventListener("input", validatePhone);
  phone.addEventListener("blur", validatePhone);
  validatePhone();
})();
