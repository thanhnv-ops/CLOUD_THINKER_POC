// src/components/PartySearchInput.js

import React from "react";
import { InputGroup, Input, FormText, Dropdown, DropdownToggle, DropdownMenu, DropdownItem } from "reactstrap";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSpinner } from "@fortawesome/free-solid-svg-icons";
import { IoIosRefresh } from "react-icons/io";
import { library } from "@fortawesome/fontawesome-svg-core";
import { fab } from "@fortawesome/free-brands-svg-icons";

library.add(fab, faSpinner);

const PartyCustomer = ({
    type, // 'buyer' hoặc 'seller'
    value,
    isInvalid,
    scamMsg = [],
    isLoading,
    isDropdownOpen,
    scam,
    sender,
    senders,

    // Functions
    onChange,
    onKeyDown,
    onClick,
    onToggleDropdown,
    onSelectSuggestion,
    getFB,
}) => {
    const isBuyer = type === "buyer";

    return (
        <>
            <InputGroup>
                <Input
                    type="text"
                    name={isBuyer ? "buyerId" : "sellerId"}
                    id={isBuyer ? "buyerId" : "sellerId"}
                    value={value}
                    onChange={onChange}
                    onKeyDown={onKeyDown}
                    onClick={onClick}
                    invalid={isInvalid}
                    autoComplete="off"
                    placeholder={`Nhập ID bên ${isBuyer ? "mua" : "bán"}...`}
                />
                <div className="input-group-text">
                    <div
                        role="button"
                        disabled={isLoading}
                        onClick={() => {
                            sender && !isLoading && getFB(sender.facebookId);
                        }}>
                        {isLoading ? (
                            <FontAwesomeIcon icon={["fas", "spinner"]} pulse fixedWidth color="#545cd8" size="lg" />
                        ) : (
                            <IoIosRefresh fontSize="18.7px" color="#545cd8" />
                        )}
                    </div>
                </div>
            </InputGroup>

            {scam && (
                <FormText color="danger">
                    {(Array.isArray(scamMsg) ? scamMsg : scamMsg ? [scamMsg] : []).map((msg, index) => (
                        <React.Fragment key={index}>
                            <span>{msg}</span>
                            <br />
                        </React.Fragment>
                    ))}
                </FormText>
            )}

            {senders && senders.length > 0 && (
                <Dropdown isOpen={isDropdownOpen} toggle={onToggleDropdown} style={{ height: 0 }} direction="down" a11y={false}>
                    <DropdownToggle style={{ width: 0, height: 0, padding: 0 }}></DropdownToggle>
                    <DropdownMenu>
                        {senders.map(item => (
                            <DropdownItem
                                key={item.id}
                                onClick={() => {
                                    onSelectSuggestion(item);
                                }}>
                                <img
                                    src={item && item.avatar ? item.avatar : "https://mayman.tathanhan.vn/images/avatars/null_avatar.png"}
                                    alt={item.name}
                                    onError={e => {
                                        e.target.onerror = null;
                                        e.target.src = "https://tathanhan.com/erroravatar.png";
                                    }}
                                    style={{
                                        width: 30,
                                        height: 30,
                                        borderRadius: "50%",
                                        marginRight: 5,
                                    }}
                                />
                                <div>
                                    <p style={{ margin: 0 }}>{item.nameCustomer}</p>
                                    <p
                                        style={{
                                            margin: 0,
                                            fontSize: "0.7rem",
                                            color: "#6c757d",
                                        }}>
                                        {item.facebookId}
                                    </p>
                                </div>
                            </DropdownItem>
                        ))}
                    </DropdownMenu>
                </Dropdown>
            )}
        </>
    );
};

export default PartyCustomer;
