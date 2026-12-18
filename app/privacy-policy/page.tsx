import { Header } from '@/components/Header'

/* The privacy policy is a document parents read, so it sits on the one warm
   light surface: cream paper on the night ground. Headings are Fraunces,
   the body copy is Inter, and there are no controls competing for attention. */
export default function PrivacyPolicy() {
  return (
    <div className="kq-ground min-h-screen w-full">
      <Header title="Privacy Policy" />

      <main className="mx-auto w-full max-w-content px-4 py-8 lg:px-10 lg:py-12">
        <article className="kq-sheet mx-auto max-w-2xl font-body text-base">
          <h1 className="font-display text-3xl text-kq-amber-ink">Privacy Policy</h1>
          <div className="mt-8 space-y-7">
            <section><h2>Stories and characters</h2>
            <p>KinderQuill sends your story ideas, chat messages and selected character images to Venice AI to create stories and artwork. It also uses Venice for requested video, music and voice generation. Only upload images you have permission to use. Leave out private details.</p></section>
            <section><h2>What stays on this device</h2>
            <p>This browser stores your bookshelf, preferences, current video job and drafts, including selected images during checkout. A browser cookie connects this device to books, reading activity and purchase credits. Clearing browser data can remove access to these items. Download a copy of finished work.</p></section>
            <section><h2>Books and links</h2>
            <p>The server stores the story, prompts, illustrated character sheet, pages and generated audio. Anyone with a book link can read its pages and download the illustrations. Removing a book from your local shelf leaves the server copy in place.</p></section>
            <section><h2>Purchases</h2>
            <p>When enabled, Stripe handles payment details on its checkout page. KinderQuill records a browser identifier, the purchase reference, the type of credit and whether you have used it.</p></section>
          </div>
        </article>
      </main>
    </div>
  )
}
