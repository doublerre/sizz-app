import { accountName, roleLabels } from "../../layouts/accountIdentity";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useAuth } from "../../context/useAuth";
import AccountNavBar from "../../components/AccountNavBar";
import { profileService, type UserProfile } from "../../services/profile.service";
import { User, Mail, Phone, Building, Shield, Camera, Save, X } from "lucide-react";
import "./MyProfilePage.css";
import {Link} from "react-router-dom";
import { useToast } from "../../context/useToast";
import { apiMessage } from "../../hooks/useApiResource";
import { useProfilePhoto } from "../../hooks/useProfilePhoto";

export default function MyProfilePage() {
    const { user } = useAuth();
    const toast = useToast();
    const photoInput = useRef<HTMLInputElement>(null);
    const [uploadingPhoto, setUploadingPhoto] = useState(false);
    const { photoUrl, refreshPhoto } = useProfilePhoto(user?.uid);

    // Profile data fetched from API
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);

    // Form state – initialized from JWT claims, then updated from API
    const [firstName, setFirstName] = useState(user?.given_name ?? "");
    const [lastName, setLastName] = useState(user?.family_name ?? "");
    const [email, setEmail] = useState(user?.email ?? user?.sub ?? "");
    const [phone, setPhone] = useState("");
    const [institution, setInstitution] = useState("");
    const [isEditing, setIsEditing] = useState(false);

    // Fetch full profile from backend
    useEffect(() => {
        if (!user?.uid) return;
        profileService.getMyProfile()
            .then((data) => {
                setProfile(data);
                setFirstName(data.firstName ?? user?.given_name ?? "");
                setLastName(data.lastName ?? user?.family_name ?? "");
                setEmail(data.email ?? user?.email ?? user?.sub ?? "");
                setPhone(data.phone ?? "");
                setInstitution(data.institution ?? "");
            })
            .catch(() => {
                // If the endpoint doesn't exist yet, fall back to JWT claims
            })
            .finally(() => setLoading(false));
    }, [user?.uid, user?.given_name, user?.family_name, user?.email, user?.sub]);

    // Derived values for display
    const userName = accountName(firstName, lastName) || "Usuario";
    const userRole = user ? roleLabels[user.role] ?? user.role : "";
    const initials = userName.slice(0, 2).toUpperCase();

    const handlePhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (!file || uploadingPhoto) return;

        if (file.size === 0 || file.size > 5 * 1024 * 1024) {
            toast.error("Selecciona una imagen de hasta 5 MB.");
            return;
        }

        setUploadingPhoto(true);
        try {
            await profileService.uploadMyPhoto(file);
            refreshPhoto();
            toast.success("Foto de perfil actualizada.");
        } catch (error) {
            toast.error(apiMessage(error));
        } finally {
            setUploadingPhoto(false);
        }
    };

    const handleSave = async () => {
        const nextFirstName = firstName.trim();
        const nextLastName = lastName.trim();
        if (!nextFirstName || !nextLastName || nextFirstName.length > 100 || nextLastName.length > 100) {
            toast.error("El nombre y los apellidos son obligatorios y deben tener máximo 100 caracteres.");
            return;
        }
        try {
            const updated = await profileService.updateMyProfile({
                firstName: nextFirstName,
                lastName: nextLastName,
            });
            const savedProfile = {
                ...updated,
                phone: updated.phone ?? profile?.phone,
                institution: updated.institution ?? profile?.institution,
            };
            setProfile(savedProfile);
            setFirstName(savedProfile.firstName);
            setLastName(savedProfile.lastName);
            setEmail(savedProfile.email);
            setPhone(savedProfile.phone ?? "");
            setInstitution(savedProfile.institution ?? "");
            setIsEditing(false);
            toast.success("Perfil actualizado correctamente.");
        } catch (error) {
            toast.error(apiMessage(error));
        }
    };

    const handleCancel = () => {
        // Reset form values to the fetched profile
        if (profile) {
            setFirstName(profile.firstName ?? "");
            setLastName(profile.lastName ?? "");
            setEmail(profile.email ?? "");
            setPhone(profile.phone ?? "");
            setInstitution(profile.institution ?? "");
        } else {
            setFirstName(user?.given_name ?? "");
            setLastName(user?.family_name ?? "");
            setEmail(user?.email ?? user?.sub ?? "");
            setPhone("");
            setInstitution("");
        }
        setIsEditing(false);
    };

    return (
        <div className="account-page my-profile-page">
            <div className="account-page-main">
                <AccountNavBar activeNav="perfil" displayName={userName} photoUrl={photoUrl} />

                <main className="account-content">
                    {/* Page header */}
                    <div className="account-page-heading my-profile-header">
                        <div>
                            <h1 className="account-page-title">Mi perfil</h1>
                            <p className="account-page-subtitle">Gestiona tu información personal y de contacto.</p>
                        </div>
                        {!isEditing && (
                            <button
                                type="button"
                                className="btn-edit"
                                onClick={() => setIsEditing(true)}
                            >
                                <Camera size={16} />
                                Editar perfil
                            </button>
                        )}
                    </div>

                    {loading && <p role="status">Cargando datos del perfil…</p>}

                    <div className="my-profile-layout">
                        {/* Profile info card */}
                        <div className="my-profile-main">
                            {/* Avatar section */}
                            <section className="profile-card avatar-section">
                                <div className="avatar-container">
                                    <div className="avatar-circle">
                                        {photoUrl ? <img src={photoUrl} alt="Foto de perfil" /> : initials}
                                    </div>
                                    <input
                                        ref={photoInput}
                                        type="file"
                                        accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                                        onChange={handlePhotoChange}
                                        hidden
                                    />
                                    <button
                                        type="button"
                                        className="avatar-upload-btn"
                                        aria-label="Cambiar foto de perfil"
                                        title="Cambiar foto de perfil (JPG o PNG, hasta 5 MB)"
                                        disabled={uploadingPhoto}
                                        onClick={() => photoInput.current?.click()}
                                    >
                                        <Camera size={18} />
                                    </button>
                                </div>
                                <div className="avatar-info">
                                    <h2 className="avatar-name">{userName}</h2>
                                    <span className="avatar-role-badge">{userRole}</span>
                                    {uploadingPhoto && <span role="status">Subiendo foto…</span>}
                                </div>
                            </section>

                            {/* Personal information */}
                            <section className="profile-card">
                                <h3 className="profile-card-title">Información personal</h3>
                                <div className="profile-grid">
                                    <div className="profile-field">
                                        <label className="profile-label" htmlFor="profile-firstname">
                                            <User size={14} />
                                            Nombre
                                        </label>
                                        <input
                                            id="profile-firstname"
                                            type="text"
                                            className="profile-input"
                                            value={firstName}
                                            onChange={(e) => setFirstName(e.target.value)}
                                            disabled={!isEditing}
                                            required
                                            maxLength={100}
                                        />
                                    </div>
                                    <div className="profile-field">
                                        <label className="profile-label" htmlFor="profile-lastname">
                                            <User size={14} />
                                            Apellido
                                        </label>
                                        <input
                                            id="profile-lastname"
                                            type="text"
                                            className="profile-input"
                                            value={lastName}
                                            onChange={(e) => setLastName(e.target.value)}
                                            disabled={!isEditing}
                                            required
                                            maxLength={100}
                                        />
                                    </div>
                                    <div className="profile-field">
                                        <label className="profile-label" htmlFor="profile-email">
                                            <Mail size={14} />
                                            Correo electrónico
                                        </label>
                                        <input
                                            id="profile-email"
                                            type="email"
                                            className="profile-input"
                                            value={email}
                                            disabled
                                        />
                                    </div>
                                    <div className="profile-field">
                                        <label className="profile-label" htmlFor="profile-phone">
                                            <Phone size={14} />
                                            Teléfono de contacto
                                        </label>
                                        <input
                                            id="profile-phone"
                                            type="tel"
                                            className="profile-input"
                                            value={phone}
                                            disabled
                                        />
                                    </div>
                                    <div className="profile-field">
                                        <label className="profile-label" htmlFor="profile-institution">
                                            <Building size={14} />
                                            Institución u organización
                                        </label>
                                        <input
                                            id="profile-institution"
                                            type="text"
                                            className="profile-input"
                                            value={institution}
                                            disabled
                                        />
                                    </div>
                                    <div className="profile-field">
                                        <label className="profile-label">
                                            <Shield size={14} />
                                            Rol
                                        </label>
                                        <input
                                            type="text"
                                            className="profile-input profile-input--readonly"
                                            value={userRole}
                                            disabled
                                        />
                                    </div>
                                </div>
                            </section>

                            {/* Action buttons */}
                            {isEditing && (
                                <div className="profile-actions">
                                    <button type="button" className="btn-cancel" onClick={handleCancel}>
                                        <X size={16} />
                                        Cancelar
                                    </button>
                                    <button type="button" className="btn-save" onClick={handleSave}>
                                        <Save size={16} />
                                        Guardar cambios
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Sidebar */}
                        <aside className="my-profile-sidebar">
                            <div className="sidebar-card">
                                <h3 className="sidebar-card-title">Resumen de actividad</h3>
                                <div className="activity-summary">
                                    <div className="activity-item">
                                        <span className="activity-value">0</span>
                                        <span className="activity-label">Reservaciones</span>
                                    </div>
                                    <div className="activity-item">
                                        <span className="activity-value">0</span>
                                        <span className="activity-label">Postulaciones</span>
                                    </div>
                                    <div className="activity-item">
                                        <span className="activity-value">0</span>
                                        <span className="activity-label">Eventos asistidos</span>
                                    </div>
                                </div>
                            </div>

                            <div className="sidebar-card">
                                <h3 className="sidebar-card-title">Acciones rápidas</h3>
                                <div className="quick-actions">
                                    {user?.role === "ADMIN" ? (
                                        <Link to="/app" className="quick-action-link">
                                            Panel de administración
                                        </Link>
                                    ) : (
                                        <>
                                            <Link to="/cuenta/nueva-reservacion" className="quick-action-link">
                                                Nueva reservación
                                            </Link>
                                            <Link to="/cuenta/reservaciones" className="quick-action-link">
                                                Ver mis reservaciones
                                            </Link>
                                            <Link to="/cuenta/becas" className="quick-action-link">
                                                Mis postulaciones
                                            </Link>
                                        </>
                                    )}
                                </div>
                            </div>

                            <div className="sidebar-card">
                                <h3 className="sidebar-card-title">Seguridad</h3>
                                <div className="security-actions">
                                    <Link to="/recuperar-contrasena" className="security-link">
                                        Cambiar contraseña
                                    </Link>
                                </div>
                            </div>
                        </aside>
                    </div>
                </main>
            </div>
        </div>
    );
}
