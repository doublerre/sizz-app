import { useEffect, useState } from "react";
import { profileService } from "../services/profile.service";

export function useProfilePhoto(userId?: string) {
    const [revision, setRevision] = useState(0);
    const [photo, setPhoto] = useState<{ userId: string; revision: number; url: string }>();

    useEffect(() => {
        if (!userId) return;

        const controller = new AbortController();
        let url: string | undefined;
        profileService.getMyPhoto(controller.signal)
            .then((image) => {
                if (!image || controller.signal.aborted) return;
                url = URL.createObjectURL(image);
                setPhoto({ userId, revision, url });
            })
            .catch(() => {
                // A photo can be unavailable independently of the rest of the profile.
            });

        return () => {
            controller.abort();
            if (url) URL.revokeObjectURL(url);
        };
    }, [userId, revision]);

    return {
        photoUrl: photo?.userId === userId && photo?.revision === revision ? photo.url : null,
        refreshPhoto: () => setRevision((value) => value + 1),
    };
}
