// Copyright (c) 2026 minimorphism
// Component MobileModal

import React, { useRef, useState, useId, useEffect } from "react";
import { createPortal } from "react-dom";
import styles from "./MobileModal.module.scss";
import { registerWidget, unregisterWidget } from "../../webgl/WebGLStore";
import {
	forceWebGLRender,
	renderWebGLNow,
	setModalAnimationActive,
} from "../../webgl/WebGLCanvas";
import { Icons } from "../Icons/Icons";

export type MobileModalProps = {
	open: boolean;
	onClose: () => void;
	title: React.ReactNode;
	children: React.ReactNode;

	titleClassName?: string;
	capsuleClassName?: string;
	closeButtonClassName?: string;
};

const OPEN_DURATION_MS = 320;
const CLOSE_DURATION_MS = 240;

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

export const MobileModal: React.FC<MobileModalProps> = ({
	open,
	onClose,
	title,
	children,
	titleClassName,
	capsuleClassName,
	closeButtonClassName,
}) => {
	const wrapperRef = useRef<HTMLDivElement>(null);
	const bgRef = useRef<HTMLDivElement>(null);
	const capsuleRef = useRef<HTMLDivElement>(null);
	const iconRef = useRef<HTMLDivElement>(null);
	const closeRef = useRef<HTMLButtonElement>(null);

	const animRafRef = useRef<number | null>(null);
	const currentYRef = useRef<number | null>(null);

	const bgId = useId();
	const capsuleId = useId();
	const iconId = useId();
	const closeId = useId();

	const [shouldRender, setShouldRender] = useState(open);

	useEffect(() => {
		if (open) {
			setShouldRender(true);
		}
	}, [open]);

	useEffect(() => {
		if (!shouldRender) return;

		registerWidget(bgId, {
			id: bgId,
			type: "mobileModal",
			ref: bgRef,
			mouse: { x: 0, y: 0, hover: 0, click: 0 },
			payload: { variant: "black" },
			layout: {
				x: 0,
				y: 0,
				width: 0,
				height: 0,
				visualScale: 1,
				radius: 36,
				zIndex: 1001,
			},
		});

		registerWidget(capsuleId, {
			id: capsuleId,
			type: "box",
			ref: capsuleRef,
			mouse: { x: 0, y: 0, hover: 0, click: 0 },
			payload: { variant: "dark-gray" },
			layout: {
				x: 0,
				y: 0,
				width: 0,
				height: 0,
				visualScale: 1,
				radius: 40,
				zIndex: 1002,
			},
		});

		registerWidget(iconId, {
			id: iconId,
			type: "box",
			ref: iconRef,
			mouse: { x: 0, y: 0, hover: 0, click: 0 },
			payload: { variant: "anodized" },
			layout: {
				x: 0,
				y: 0,
				width: 0,
				height: 0,
				visualScale: 1,
				radius: 16,
				zIndex: 1003,
			},
		});

		registerWidget(closeId, {
			id: closeId,
			type: "box",
			ref: closeRef,
			mouse: { x: 0, y: 0, hover: 0, click: 0 },
			payload: { variant: "dark-gray" },
			layout: {
				x: 0,
				y: 0,
				width: 0,
				height: 0,
				visualScale: 1,
				radius: 22,
				zIndex: 1002,
			},
		});

		return () => {
			unregisterWidget(bgId);
			unregisterWidget(capsuleId);
			unregisterWidget(iconId);
			unregisterWidget(closeId);
		};
	}, [shouldRender, bgId, capsuleId, iconId, closeId]);

	useEffect(() => {
		if (!shouldRender) return;
		const wrapper = wrapperRef.current;
		if (!wrapper) return;

		if (animRafRef.current !== null) {
			cancelAnimationFrame(animRafRef.current);
			animRafRef.current = null;
		}

		const panelHeight =
			bgRef.current?.offsetHeight || wrapper.offsetHeight || 360;
		const offscreenY = panelHeight + 48;

		const isFreshOpen = open && currentYRef.current === null;
		const fromY =
			currentYRef.current !== null
				? currentYRef.current
				: open
					? offscreenY
					: 0;
		const toY = open ? 0 : offscreenY;
		const duration = open ? OPEN_DURATION_MS : CLOSE_DURATION_MS;

		wrapper.style.transform = `translate3d(0, ${fromY.toFixed(2)}px, 0)`;
		currentYRef.current = fromY;

		if (isFreshOpen) {
			setModalAnimationActive(false);
			renderWebGLNow(true);
		}

		setModalAnimationActive(true);
		const startTime = performance.now();

		const tick = (now: number) => {
			const rawT = Math.min(1, Math.max(0, (now - startTime) / duration));
			const eased = easeOutCubic(rawT);
			const nextY = fromY + (toY - fromY) * eased;

			currentYRef.current = nextY;
			wrapper.style.transform = `translate3d(0, ${nextY.toFixed(2)}px, 0)`;

			renderWebGLNow(false);

			if (rawT < 1) {
				animRafRef.current = requestAnimationFrame(tick);
			} else {
				animRafRef.current = null;
				setModalAnimationActive(false);
				if (open) {
					currentYRef.current = 0;
					wrapper.style.transform = "translate3d(0, 0, 0)";
					renderWebGLNow(true);
				} else {
					currentYRef.current = null;
					setShouldRender(false);
					forceWebGLRender(120, true);
				}
			}
		};

		animRafRef.current = requestAnimationFrame(tick);

		return () => {
			if (animRafRef.current !== null) {
				cancelAnimationFrame(animRafRef.current);
				animRafRef.current = null;
			}
			setModalAnimationActive(false);
		};
	}, [open, shouldRender]);

	useEffect(() => {
		return () => {
			if (animRafRef.current !== null) {
				cancelAnimationFrame(animRafRef.current);
				animRafRef.current = null;
			}
			setModalAnimationActive(false);
		};
	}, []);

	if (!shouldRender || typeof document === "undefined") return null;

	return createPortal(
		<div data-mds-modal-root="true" data-no-swipe-back="true">
			<div
				data-mds-overlay="true"
				className={`${styles["mds-modal-overlay"]} ${
					open ? styles["mds-modal-overlay--open"] : ""
				}`}
				onClick={onClose}
			/>
			<div
				ref={wrapperRef}
				className={`${styles["mds-modal-wrapper"]} ${
					open ? styles["mds-modal-wrapper--open"] : ""
				}`}
			>
				<div
					ref={bgRef}
					data-mds-modal-panel="true"
					className={`${styles["gl-widget"]} ${styles["mds-modal-bg"]}`}
				>
					<div className={styles["mds-modal-header"]}>
						<div
							ref={capsuleRef}
							className={`${styles["gl-widget"]} ${styles["mds-modal-capsule"]} ${capsuleClassName || ""}`}
						>
							<div
								ref={iconRef}
								className={`${styles["gl-widget"]} ${styles["mds-modal-capsule-icon"]}`}
							>
								<Icons.Alert />
							</div>
							<span
								className={`${styles["mds-modal-title"]} ${titleClassName || ""}`}
							>
								{title}
							</span>
						</div>

						<button
							ref={closeRef}
							className={`${styles["gl-widget"]} ${styles["mds-modal-close-btn"]} ${closeButtonClassName || ""}`}
							onClick={onClose}
						>
							<Icons.CloseModal size={60} />
						</button>
					</div>

					<div className={styles["mds-modal-content"]}>
						{children}
					</div>
				</div>
			</div>
		</div>,
		document.body
	);
};
