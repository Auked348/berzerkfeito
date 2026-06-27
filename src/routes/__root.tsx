import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";

import appCss from "../styles.css?url";
import { CartProvider } from "@/lib/cart";
import { CartDrawer } from "@/components/CartDrawer";
import { saveTrackingParams } from "@/lib/utm";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Berzerk" },
      { name: "description", content: "An e-commerce application that replicates the design, structure, and functionality of the Berzerk store." },
      { name: "author", content: "Berzerk" },
      { property: "og:title", content: "Berzerk" },
      { property: "og:description", content: "An e-commerce application that replicates the design, structure, and functionality of the Berzerk store." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:site", content: "@Berzerk" },
      { name: "twitter:title", content: "Berzerk" },
      { name: "twitter:description", content: "An e-commerce application that replicates the design, structure, and functionality of the Berzerk store." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/bbb06193-4d65-4df1-a4fd-acb1f18b9be5/id-preview-7322cc96--da90dc41-0008-4db1-a9b5-f7206909c713.lovable.app-1779888601276.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/bbb06193-4d65-4df1-a4fd-acb1f18b9be5/id-preview-7322cc96--da90dc41-0008-4db1-a9b5-f7206909c713.lovable.app-1779888601276.png" },
    ],
    links: [
      { rel: "icon", href: "https://berzerk.com.br/cdn/shop/files/grrgr_a1511cc4-084c-4146-86c4-0cb84f2eb8d1.png?v=1768481200&width=32", type: "image/png" },
      {
        rel: "preload",
        as: "image",
        href: "https://cdn.shopify.com/s/files/1/0653/3975/2616/files/batch_Banner_Principal_-_Op5_-_Desktop.webp?v=1777644840",
      },
      { rel: "preconnect", href: "https://cdn.shopify.com" },
      { rel: "preconnect", href: "https://berzerk.com.br" },
      { rel: "preconnect", href: "https://uvifzzbfnyspqygbiyzd.supabase.co" },
      { rel: "preconnect", href: "https://cdn.utmify.com.br" },
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
    scripts: [
      {
        children: `
          window.pixelId = "6a2bdc96c7e361bbd354ff50";
          (window.requestIdleCallback||function(cb){setTimeout(cb,1)})(function(){
            var a = document.createElement("script");
            a.async = true;
            a.defer = true;
            a.src = "https://cdn.utmify.com.br/scripts/pixel/pixel.js";
            document.head.appendChild(a);
          });
        `,
      },
      {
        children: `
          window.tikTokPixelId = "6a3e256c7c6387a65bc8b8ce";
          (window.requestIdleCallback||function(cb){setTimeout(cb,1)})(function(){
            var a = document.createElement("script");
            a.async = true;
            a.defer = true;
            a.src = "https://cdn.utmify.com.br/scripts/pixel/pixel-tiktok.js";
            document.head.appendChild(a);
          });
        `,
      },
      {
        src: "https://cdn.utmify.com.br/scripts/utms/latest.js",
        async: true,
        defer: true,
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  useEffect(() => {
    saveTrackingParams();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <Outlet />
        <CartDrawer />
      </CartProvider>
    </QueryClientProvider>
  );
}
