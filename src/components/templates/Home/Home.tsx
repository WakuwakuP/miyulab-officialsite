import ContentCard from 'components/containers/ContentCard'
import Link from 'next/link'
import { LuArrowRight } from 'react-icons/lu'
import styles from 'styles/components/templates/Home.module.css'
import { type ContentModify } from 'types'
import { HomeSections } from './HomeSections'

interface HomeProps {
  contents: ContentModify[]
}

const Latest = ({ contents }: HomeProps) => (
  <>
    <h2>Latest</h2>
    <div className={styles.articles}>
      {contents.map((content) => (
        <ContentCard
          content={content}
          key={content.id}
          sizes="(width < 600px) min(90vw, 39vh), (aspect-ratio < 1/1) min(45vw, 380px), (width < 640px) 45vw, min(24vw, 39vh)"
        />
      ))}
      {contents.length === 0 && <p>現在、公開中の記事はありません。</p>}
    </div>
    <Link className={styles.more} href="/content/latest">
      記事一覧 <LuArrowRight aria-hidden="true" />
    </Link>
  </>
)

const Profile = () => (
  <>
    <h2>Profile</h2>
    <h3 className={styles.name}>みゆ</h3>
    <p className={styles.bio}>
      ゲームで遊んだり、コードを書いたり。
      <br />
      好きなゲームをもっと楽しむための
      <br />
      Webツールを作っています。
    </p>
    <Link className={styles.more} href="/products">
      プロダクトを見る <LuArrowRight aria-hidden="true" />
    </Link>
  </>
)

export const Home = (props: HomeProps) => (
  <HomeSections latest={<Latest {...props} />} profile={<Profile />} />
)
