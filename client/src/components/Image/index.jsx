import React, { useState } from "react";
import { getFBInfo } from "../../services/boxService";
import { useEffect } from "react";

export default function AvatarImage({
    src,
    name,
    size = 38,
    fallback = "https://tathanhan.com/erroravatar.png",
    facebookId,
    handleClick = () => {},
}) {
    const [imgSrc, setImgSrc] = useState(src);

    useEffect(() => {
        if (imgSrc === "https://mayman.tathanhan.vn/images/avatars/null_avatar.png") setImgSrc(src);
    }, [src]);

    const handleError = async e => {
        e.target.onerror = null;
        setImgSrc(fallback);
        if (!facebookId) return;
        try {
            const res = await getFBInfo(facebookId);
            if (res.data?.avatar) setImgSrc(res.data.avatar);
        } catch (error) {}
    };

    return (
        <img
            className="rounded-circle cursor-pointer"
            data-tooltip-id="my-tooltip"
            data-tooltip-content={name}
            src={imgSrc || fallback}
            alt={name || ""}
            onError={handleError}
            style={{
                width: size,
                height: size,
                objectFit: "cover",
            }}
            onClick={handleClick}
        />
    );
}
