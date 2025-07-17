'use client';
import { useProfileStore } from "@/lib/profileStore";

export default function Settings() {
  const setProfileImage = useProfileStore((state) => state.setProfileImage);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfileImage(URL.createObjectURL(file));
    }
  };

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Settings Page</h1>
      <input
        type="file"
        accept="image/*"
        onChange={handleImageChange}
        className="border p-2 rounded"
      />
    </div>
  );
}

