"use client";
import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_CONFIG, DEFAULT_HOME, type HomeContent, type SiteConfig } from "./site-config-defaults";

const ConfigContext = createContext<SiteConfig>(DEFAULT_CONFIG);
const HomeContext = createContext<HomeContent>(DEFAULT_HOME);

export const SiteConfigProvider = ({ config, children }: { config: SiteConfig; children: ReactNode }) => (
    <ConfigContext.Provider value={config}>{children}</ConfigContext.Provider>
);
export const HomeContentProvider = ({ content, children }: { content: HomeContent; children: ReactNode }) => (
    <HomeContext.Provider value={content}>{children}</HomeContext.Provider>
);

export const useSiteConfig = () => useContext(ConfigContext);
export const useHomeContent = () => useContext(HomeContext);
