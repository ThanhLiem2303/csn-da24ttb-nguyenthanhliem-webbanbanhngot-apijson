export const storeEmail = '110124239@st.tvu.edu.vn'
export const storeSupportUrl = import.meta.env.VITE_MESSENGER_URL || import.meta.env.VITE_ZALO_URL ||
  import.meta.env.VITE_FACEBOOK_URL || `mailto:${storeEmail}`
