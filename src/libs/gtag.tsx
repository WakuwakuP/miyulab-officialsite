export const GA_ID = process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID || ''

// IDが取得できない場合を想定する
export const existsGaId = GA_ID !== ''

// PVを測定する
export const pageView = (path: string) => {
  gtag('config', GA_ID, {
    page_path: path,
  })
}

// GAイベントを発火させる
export const event = ({ action, category, label, value = '' }: Event) => {
  if (!existsGaId) {
    return
  }

  gtag('event', action, {
    event_category: category,
    event_label: label ? JSON.stringify(label) : '',
    value,
  })
}

export const GoogleAnalytics = () => (
  <>
    {existsGaId && (
      <>
        <script
          defer={true}
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        />
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: Official Google Analytics script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${GA_ID}');
            `,
          }}
          defer={true}
        />
      </>
    )}
  </>
)

// イベントを型で管理
interface ContactEvent {
  action: 'submit_form'
  category: 'contact'
}

interface ClickEvent {
  action: 'click'
  category: 'other'
}

export type Event = (ContactEvent | ClickEvent) & {
  label?: Record<string, string | number | boolean>
  value?: string
}
