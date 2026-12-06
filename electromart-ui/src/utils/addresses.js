const keyFor = (email) => `addresses:${email}`;

export const getAddresses = (email) => {
  try {
    return JSON.parse(localStorage.getItem(keyFor(email))) || [];
  } catch {
    return [];
  }
};

const writeAddresses = (email, list) => {
  localStorage.setItem(keyFor(email), JSON.stringify(list));
};

export const addAddress = (email, address) => {
  writeAddresses(email, [...getAddresses(email), { ...address, id: Date.now() }]);
};

export const updateAddress = (email, id, address) => {
  writeAddresses(
    email,
    getAddresses(email).map((a) => (a.id === id ? { ...a, ...address, id } : a))
  );
};

export const deleteAddress = (email, id) => {
  writeAddresses(email, getAddresses(email).filter((a) => a.id !== id));
};

// Email badalne par purane email ka data naye email par le jao
export const migrateUserEmail = (oldEmail, newEmail) => {
  if (!oldEmail || !newEmail || oldEmail === newEmail) return;

  const list = getAddresses(oldEmail);
  if (list.length) writeAddresses(newEmail, [...getAddresses(newEmail), ...list]);
  localStorage.removeItem(keyFor(oldEmail));

  try {
    const orders = JSON.parse(localStorage.getItem("orders")) || [];
    localStorage.setItem(
      "orders",
      JSON.stringify(orders.map((o) => (o.userEmail === oldEmail ? { ...o, userEmail: newEmail } : o)))
    );
  } catch {
    // orders kharab ho to ignore
  }
};