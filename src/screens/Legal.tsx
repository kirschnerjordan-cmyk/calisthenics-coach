import type { ReactNode } from 'react';
import { LEGAL_VERSION } from '../cloud/auth';
import { fmt } from '../engine/dates';
import { WAIVERS } from '../engine/waivers';
import { IconBtn, go } from '../ui/kit';

// The legal pages. They open without signing in. When the wording changes in a way that matters,
// change LEGAL_VERSION in cloud/auth.ts too: it is stored with each new account's agreement.

/** Where people can reach whoever runs the app. Replace with an email address before opening sign-ups to the public. */
const CONTACT = 'jordan.kirschner@icloud.com';
const Contact = () => <a href={`mailto:${CONTACT}`}>{CONTACT}</a>;

const PAGES: Record<string, { title: string; body: ReactNode }> = {
  '/privacy': {
    title: 'Privacy policy',
    body: <>
      <p>FlexIQ is a free training tracker run by an individual in the United States. This page says what the app stores, where, and what you can do about it. The short version: your data is used to run your tracker and to count totals for the whole service, such as how many accounts, guest devices and logged workouts there are. The person running FlexIQ sees those totals on an admin page, which shows nothing about any one person. Your data is never sold, and there are no ads or third-party analytics or trackers.</p>
      <h2>What is stored</h2>
      <ul>
        <li><b>As a guest:</b> what you log is not saved. It is gone when you close or reload the app, and we never receive it.</li>
        <li><b>Guest device count:</b> as a guest, your browser makes up a random ID and sends it to us at most once a day. We keep the ID and the first and last day it was seen, only to count how many devices use the app. It holds no name, email or anything you logged. Turn it off in Profile, which also removes the ID from our database. Browsers that send Global Privacy Control or Do Not Track are not counted.</li>
        <li><b>With an account:</b> your email address, a scrambled (hashed) form of your password, when you signed up and signed in, and your agreement to these terms.</li>
        <li><b>Your confirmations, with an account:</b> when you agree to the safety question for flips and tricks or for heavy lifts, or confirm that you are 18 or older before adding progress photos, we save which question it was, the version of its wording, and the time. We don’t ask for or save your age or date of birth. If you go back without agreeing, nothing is saved. A guest’s answers stay in memory and are gone when the app is closed or reloaded.</li>
        <li><b>Your training data, with an account:</b> the name you enter, height, body weight, goals, schedule, workouts, stretches, cardio sessions, skill progress, notes and app settings.</li>
        <li><b>Moves you show us, with an account:</b> when the app doesn’t have a move or stretch, you can request a video of it, with a YouTube link or a screenshot if you like. We keep the move’s name and any link and small copy of a screenshot you add, tied to your account, only to build a picture and steps for that move. Sending one is optional. Don’t send pictures of other people without their permission. They are deleted with your account, and you can ask us to remove one sooner.</li>
        <li><b>Progress photos, with an account, for people 18 and older only:</b> pictures you choose to add of yourself, with the date you give each one. They are made smaller on your device first, which also removes the location and camera details stored in the file. Only your account can open them in the app. They are never shared or shown in our admin totals. Adding them is optional, and you confirm once that you are 18 or older before the first one. Don’t add pictures of other people, or nude or sexual pictures.</li>
        <li><b>Location:</b> only if you turn on GPS for a live cardio session. It is used on your device to measure distance. Your latest position is kept on the device while the session runs and removed when it ends. Only the total distance is saved.</li>
        <li><b>Technical data:</b> the companies that host the app see your IP address and browser type when you connect, as every website does, and keep short-term logs for security.</li>
      </ul>
      <h2>Why it is used</h2>
      <p>To show your tracker, keep it in sync between your devices, sign you in, send account emails you ask for, and keep the service secure. Your confirmations are used to ask each question only once, to keep photos to adults, and as a record that you were told about the risks. We also look at combined totals, such as the number of accounts and guest devices, workouts logged and skill steps reached, to see how the app is used. The totals don’t show what any one person logged. For people in the EEA and UK, the legal bases are your consent for body and training data, our agreement with you for running the account, and our legitimate interest in keeping the service secure, keeping a record of your confirmations and knowing how much it is used.</p>
      <h2>Who else handles it</h2>
      <ul>
        <li><b>Supabase</b> stores accounts and synced data on servers in the United States.</li>
        <li><b>Netlify</b> and <b>GitHub Pages</b> deliver the app’s files.</li>
      </ul>
      <p>They process data to provide their service to us. We don’t share your data with anyone else, unless the law requires it.</p>
      <h2>Storage in your browser</h2>
      <p>The app uses your browser’s storage to keep your data, your sign-in, your confirmations and your settings, to remember that a guest agreed to the Terms, and to work offline. It sets no advertising or tracking cookies.</p>
      <h2>How long it is kept</h2>
      <p>Until you delete it. A guest device ID is removed when you turn counting off, or after 13 months without a visit. Each photo stays until you delete it, or use Clear all data. Your confirmations can’t be changed or removed one by one, and Clear all data keeps them. They are deleted with your account. Deleting your account in Profile removes your account, confirmations, photos and synced data from the live database right away. Copies in our providers’ backups and logs, if any, expire on their own schedule.</p>
      <h2>Your choices</h2>
      <ul>
        <li><b>See or take your data:</b> Profile, then Export my data. Photos are saved one at a time: open a photo, then Save to this device.</li>
        <li><b>Correct it:</b> edit it in the app.</li>
        <li><b>Delete it or withdraw consent:</b> Profile, then Clear all data or Delete account.</li>
        <li><b>Ask us or object:</b> contact us as below. We won’t treat you differently for using these rights. If you are in the EEA or UK you can also complain to your data protection authority.</li>
      </ul>
      <p>These choices are open to everyone, wherever you live.</p>
      <h2>Age</h2>
      <p>FlexIQ is not for children under 13, or under the older minimum age for online services where you live. Progress photos are only for people 18 and older. If you believe a child has made an account, or that someone under 18 has added photos, tell us and we will delete them.</p>
      <h2>Security</h2>
      <p>Data travels over encrypted connections, and database rules let each account read only its own data. No service is perfectly secure. If a breach affects your data, we will tell you and the authorities as the law requires.</p>
      <h2>Changes and contact</h2>
      <p>If this policy changes in a way that matters, the app shows a notice on your Home page. Questions and requests: <Contact />.</p>
      <p><a href="#/health-data">Consumer health data policy</a> · <a href="#/terms">Terms of use</a></p>
    </>,
  },
  '/health-data': {
    title: 'Consumer health data',
    body: <>
      <p>Some laws, including Washington’s My Health My Data Act, give extra protection to data about your body and health. This page covers that data and adds to the <a href="#/privacy">privacy policy</a>.</p>
      <h2>What we collect, and from where</h2>
      <p>Body weight, height, workouts, stretches, cardio sessions, skill progress, progress photos (18 and older only), training goals and any notes you write. We also keep your confirmations: that you agreed to the safety question for flips and tricks or for heavy lifts, or confirmed that you are 18 or older for photos, with the version of the wording and the time. It all comes from what you enter, or from your device’s GPS if you turn that on, in which case only the distance is saved.</p>
      <h2>Why</h2>
      <p>To show your progress, plan your sessions and sync them between your devices. Confirmations are kept so each question is asked once, and as a record of your answer. We also add up combined totals from accounts, such as workouts logged and skill steps reached, to see how the app is used. We ask for your consent before you create an account. What guests log is not saved or sent to us.</p>
      <h2>Who receives it</h2>
      <p>Supabase, which stores all of the data listed above for us. We share it with no one else, have no affiliates, and never sell it.</p>
      <h2>Your rights</h2>
      <ul>
        <li><b>Confirm and see it:</b> it is all in the app, and Profile, then Export my data gives you a copy of everything except photos, which you save one at a time from the photo itself.</li>
        <li><b>Withdraw consent and delete it:</b> Profile, then Delete account.</li>
        <li><b>Ask or appeal:</b> contact us through <Contact />. If we turn down a request you can appeal the same way. If the appeal is turned down, you can complain to your state’s attorney general. In Washington that is at <a href="https://www.atg.wa.gov/file-complaint" target="_blank" rel="noopener noreferrer">atg.wa.gov/file-complaint</a>.</li>
      </ul>
    </>,
  },
  '/terms': {
    title: 'Terms of use',
    body: <>
      <p>By using FlexIQ you agree to these terms. If you don’t agree, please don’t use the app.</p>
      <h2>Train safely: this is not medical advice</h2>
      <p>FlexIQ gives general fitness information. It is not medical advice, a diagnosis or a personal training service, and nobody reviews your plan. Weight training, bodyweight training, stretching and cardio can cause serious injury. <b>Talk to a doctor before you start</b> if you have a heart condition, high blood pressure, an injury, are pregnant or recently gave birth, take medication that affects exercise, or haven’t trained in a while.</p>
      <p><b>Stop right away</b> if you feel chest pain, dizziness, faintness, unusual shortness of breath or sharp pain, and get medical help. In an emergency, call your local emergency number. Check that bars, rings and other equipment are secure and can hold you, and don’t use the app while driving or where looking at a screen is unsafe. The figures, steps, targets and starting levels are general, are worked out by software and can be wrong for you. Flips, handstands, rings and heavy lifts are advanced: learn them from a qualified coach, with a spotter and the right equipment. You choose what to attempt, and you do it at your own risk.</p>
      <h2>Flips and heavy lifts</h2>
      <p>Before you open, plan or log one of these moves, the app asks you once to read and agree to a warning:</p>
      <ul>
        <li><b>Flips and tricks:</b> {WAIVERS.tricks.text}</li>
        <li><b>Heavy lifts,</b> such as barbell squats, bench presses, deadlifts, overhead presses, cleans, snatches and jerks: {WAIVERS.heavy.text}</li>
      </ul>
      <p>What you agree to is: “{WAIVERS.heavy.box}” If you don’t agree, you can use the rest of the app. We ask again only if the wording changes.</p>
      <h2>Who can use it</h2>
      <p>You must be at least 13, or the older minimum age for online services where you live. If you are under 18, a parent or guardian must agree to these terms for you. You confirm this once, when you create an account or look around as a guest. We don’t ask for or keep your age or date of birth.</p>
      <h2>Progress photos are for adults only</h2>
      <p>You may add progress photos only if you are 18 or older, and only of yourself. Never upload nude or sexual photos, or photos of anyone else. We may delete photos and close accounts that break this rule. You can look at and delete your own photos at any time.</p>
      <h2>Your account and data</h2>
      <p>Keep your password private and use your own email address. Your data belongs to you. You let us store and process it only to run the app for you. Keep your own export of anything you can’t afford to lose.</p>
      <h2>What you send us</h2>
      <p>If you send a link, name or screenshot to ask for a move, send only what you have the right to share. You let us look at it and use it to build that move. We don’t publish what you send.</p>
      <h2>Fair use</h2>
      <p>Don’t try to break into the app or other people’s accounts, overload it, use it to break the law, or copy and resell it. We may limit or close accounts that do.</p>
      <h2>Ownership</h2>
      <p>The FlexIQ name, logo, design and text belong to FlexIQ’s owner. Open-source parts, including the 3D exercise figure, belong to their authors and are listed under <a href="#/licenses">Open-source licenses</a>.</p>
      <h2>The service</h2>
      <p>FlexIQ is free and provided “as is” and “as available”, without warranties of any kind, as far as the law allows. It may change, have errors, be unavailable or end. If it ends, we will try to give you time to export your data.</p>
      <h2>Liability</h2>
      <p>As far as the law allows, FlexIQ’s owner is not liable for injuries, lost data or indirect losses from using the app. Nothing here limits liability that can’t legally be limited, or takes away rights you have as a consumer where you live.</p>
      <h2>Copyright complaints</h2>
      <p>If you believe something in FlexIQ copies your work without permission, write to <Contact /> with what the work is, where it appears in the app and how to reach you. We will look at it and remove what should not be there.</p>
      <h2>Law, changes and contact</h2>
      <p>These terms follow the laws of the State of New York, USA, along with any consumer protections of the place where you live. If they change in a way that matters, the app shows a notice on your Home page. If a court finds one part invalid, the rest still applies. Questions: <Contact />.</p>
      <p><a href="#/privacy">Privacy policy</a></p>
    </>,
  },
  '/licenses': {
    title: 'Open-source licenses',
    body: <>
      <p>FlexIQ is built with these projects, used under licenses that allow it. The <a href="./third-party-licenses.txt" target="_blank" rel="noopener noreferrer">full license texts</a> ship with the app.</p>
      <ul>
        <li><b>Archivo</b>, the typeface. Copyright 2020 The Archivo Project Authors. SIL Open Font License 1.1, which allows free use in websites and apps, commercial ones included.</li>
        <li><b>React, React DOM and Scheduler.</b> Copyright Meta Platforms, Inc. and affiliates. MIT License.</li>
        <li><b>three.js</b>, which draws the exercise figure. Copyright three.js authors. MIT License.</li>
        <li><b>The figure’s muscles</b> are adapted from <a href="https://github.com/Charleeh/ecorche" target="_blank" rel="noopener noreferrer">Écorché</a> by Charleeh, licensed <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>. Écorché is built from two sources: “<a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html" target="_blank" rel="noopener noreferrer">BodyParts3D</a>, © The Database Center for Life Science licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC Attribution 4.0 International</a>”, and Z-Anatomy by Gauthier Kervyn, CC BY-SA 4.0. We changed them: the muscles were selected, simplified, reshaped, given joints, recoloured and posed. The adapted 3D body, and the pictures and animations made with it, are shared under CC BY-SA 4.0 as well, so you may reuse those under the same licence with the same credits. None of these authors endorse FlexIQ.</li>
        <li><b>The figure’s head, hands and feet</b> come from MakeHuman, released into the public domain (CC0).</li>
        <li><b>Exercise names.</b> The list of exercise names, with the muscle and equipment for each, started from <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noopener noreferrer">Free Exercise DB</a> (The Unlicense), based on exercises.json by Ollie Jennings. Its written instructions and photos are not used. Every how-to in FlexIQ was written for FlexIQ.</li>
      </ul>
      <p>The icons, logo and charts were drawn for this app. The sounds are made by the app itself. It uses no stock photos, music or recordings. Product and brand names belong to their owners, who are not connected with FlexIQ.</p>
      <p>Think something here is yours, or a credit is wrong? Write to <Contact /> and we will fix it.</p>
    </>,
  },
};

export const isLegal = (route: string) => route in PAGES;

export function LegalScreen({ route }: { route: string }) {
  const { title, body } = PAGES[route];
  return (
    <main className="screen legal">
      <header className="hdr">
        <div className="hdr-top"><IconBtn n="back" label="Back" onClick={() => (history.length > 1 ? history.back() : go('/'))} /></div>
        <h1 className="display">{title}</h1>
        <p className="small muted">Last updated {fmt(LEGAL_VERSION, { month: 'long', day: 'numeric', year: 'numeric' })}</p>
      </header>
      {body}
    </main>
  );
}

/** The links that must be reachable from the sign-in screen and Profile. */
export function LegalLinks() {
  return (
    <nav className="legal-links small" aria-label="Legal">
      <a href="#/privacy">Privacy</a><a href="#/health-data">Health data</a><a href="#/terms">Terms</a><a href="#/licenses">Licenses</a>
    </nav>
  );
}
