import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import logo from "../assets/logo_zigzag_main.svg";
import { ChevronDown, ChevronUp, LogOut } from "lucide-react";
import { useAuth } from "../context/useAuth";
import { accountName, roleLabels } from "../layouts/accountIdentity";
import { profileService } from "../services/profile.service";
import { useProfilePhoto } from "../hooks/useProfilePhoto";
import "./AccountNavBar.css";

interface AccountNavBarProps {
    displayName?: string;
    photoUrl?: string | null;
    activeNav: "reservaciones" | "nueva-reservacion" | "perfil";
}

export default function AccountNavBar({ displayName, photoUrl, activeNav }: AccountNavBarProps) {
    const [dropdownOpen, setDropdownOpen] = useState(false);

    const { user, logout } = useAuth();
    const userId = user?.uid;
    const { photoUrl: fetchedPhotoUrl } = useProfilePhoto(photoUrl === undefined ? userId : undefined);
    const avatarUrl = photoUrl === undefined ? fetchedPhotoUrl : photoUrl;
    const [profileName, setProfileName] = useState<{ userId: string; name: string } | null>(null);

    useEffect(() => {
        if (!userId || displayName !== undefined) return;

        let active = true;
        profileService.getMyProfile()
            .then(({ firstName, lastName }) => {
                if (active) setProfileName({ userId, name: accountName(firstName, lastName) });
            })
            .catch(() => {
                // The session claims can still supply a name if the profile is unavailable.
            });
        return () => { active = false; };
    }, [userId, displayName]);

    const savedName = profileName && profileName.userId === userId ? profileName.name : "";
    const userName = displayName || savedName || accountName(user?.given_name, user?.family_name) || "Usuario";
    const userRole = user ? roleLabels[user.role] ?? user.role : "";
    const initials = userName.slice(0, 2).toUpperCase();

    return (
        <header className="account-header">
            <Link className="account-brand" to="/" aria-label="ZigZag, inicio">
                <img src={logo} alt="ZigZag" />
            </Link>
            <nav className="account-nav" aria-label="Navegación de cuenta">
                <Link
                    to="/cuenta/reservaciones"
                    className={activeNav === "reservaciones" ? "active" : ""}
                    aria-current={activeNav === "reservaciones" ? "page" : undefined}
                >
                    Mis reservaciones
                </Link>
                <Link
                    to="/cuenta/nueva-reservacion"
                    className={activeNav === "nueva-reservacion" ? "active" : ""}
                    aria-current={activeNav === "nueva-reservacion" ? "page" : undefined}
                >
                    Nueva reservación
                </Link>
                <Link
                    to="/cuenta/perfil"
                    className={activeNav === "perfil" ? "active" : ""}
                    aria-current={activeNav === "perfil" ? "page" : undefined}
                >
                    Mi perfil
                </Link>
            </nav>
            <div className="account-user">
                <button
                    className="account-user-trigger"
                    type="button"
                    onClick={() => setDropdownOpen((prev) => !prev)}
                    aria-expanded={dropdownOpen}
                    aria-label="Menú de usuario"
                >
                    <span className="account-avatar">
                        {avatarUrl ? <img src={avatarUrl} alt="" /> : initials}
                    </span>
                    <span className="account-user-copy">
                        <strong title={userName}>{userName}</strong>
                        <small>{userRole}</small>
                    </span>
                    {dropdownOpen ? (
                        <ChevronUp className="account-user-chevron" size={16} />
                    ) : (
                        <ChevronDown className="account-user-chevron" size={16} />
                    )}
                </button>
                {dropdownOpen && (
                    <div className="account-dropdown">
                        <Link
                            className="account-dropdown-item"
                            to="/login"
                            onClick={() => {
                                setDropdownOpen(false);
                                logout();
                            }}
                        >
                            <LogOut size={16} />
                            Cerrar sesión
                        </Link>
                    </div>
                )}
            </div>
        </header>
    );
}
