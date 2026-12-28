import React, { useCallback, useEffect, useState } from "react";
import Loader from "react-loaders";
import { Button, FormText } from "reactstrap";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCopy } from "@fortawesome/free-solid-svg-icons";
import { genQrService } from "../../../services/getInfoService";

const QRCodeImage = ({ data, style }) => {
    const [isLoading, setIsLoading] = useState(true);
    const [imageCopied, setImageCopied] = useState(false);
    const [imageBase64, setImageBase64] = useState("");
    const [check, setCheck] = useState(true);

    const genQr = useCallback(async () => {
        if (check) {
            setIsLoading(true);
        }
        const res = await genQrService(data);
        setImageBase64(res.base64);
        if (check) {
            setIsLoading(false);
            setCheck(false);
        }
    }, [data, check]);

    useEffect(() => {
        genQr();
    }, []);

    const copyToClipboard = async () => {
        try {
            const res = await fetch(imageBase64);
            const blob = await res.blob();
            const item = new ClipboardItem({ [blob.type]: blob });

            await navigator.clipboard.write([item]);
            setImageCopied(true);
        } catch (err) {
            alert("Không thể copy ảnh");
            console.error("Copy failed:", err);
        }
    };

    return (
        <>
            <div style={{ textAlign: "center" }}>
                {isLoading ? (
                    <div className="loader-wrapper d-flex justify-content-center align-items-center w-100 mt-5">
                        <Loader type="ball-spin-fade-loader" />
                    </div>
                ) : (
                    <img src={imageBase64} alt="Base64" width={600} height={776} style={{ ...style, cursor: "pointer" }} onClick={copyToClipboard} />
                )}
            </div>
            <div
                style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    width: "100%",
                }}>
                <Button color="link" onClick={copyToClipboard}>
                    <FontAwesomeIcon icon={faCopy} color="#545cd8" size="lg" />
                </Button>
            </div>
            {imageCopied && (
                <div className="text-center" style={{ width: "100%" }}>
                    <FormText color="success">Image has been copied.</FormText>
                </div>
            )}
        </>
    );
};

export default QRCodeImage;
