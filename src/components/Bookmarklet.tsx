import { useEffect, useRef, useState } from "react";
import { PHONE, useMedia } from "../hooks/useMedia";
import { bookmarklet } from "../lib/bookmarklet";

/** Footer help for a computer: a link to drag to the bookmarks bar. On a job ad page it opens the add dialog
 *  prefilled, like the share menu on the phone. */
export function BookmarkletHelp() {
  const phone = useMedia(PHONE);
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState(false);
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    // React refuses javascript: addresses in href, so the attribute is set directly.
    const appUrl = new URL(import.meta.env.BASE_URL, location.origin).toString();
    link.current?.setAttribute("href", bookmarklet(appUrl));
  }, [open]);

  if (phone) return null; // the phone has the share menu
  return (
    <>
      <button type="button" className="linkbtn" aria-expanded={open} onClick={() => setOpen(!open)}>
        Lisää ilmoituksia tietokoneelta
      </button>
      {open && (
        <div className="bookmarklet">
          <a
            ref={link}
            className="bookmarklet-link pix"
            onClick={(e) => {
              e.preventDefault();
              setHint(true);
            }}
          >
            + Työnhaku
          </a>
          <div>
            <p>
              Vedä tämä kirjanmerkkipalkkiin (Ctrl+Shift+B näyttää palkin). Paina kirjanmerkkiä työpaikkailmoituksen
              sivulla, niin lisäys aukeaa tänne valmiiksi täytettynä, kuten puhelimen Jaa-valikosta.
            </p>
            <p>
              Jos sivun otsikko ei kerro tehtävää, maalaa tehtävänimike ja työnantaja ennen painamista. LinkedInissä
              toimii parhaiten, kun ilmoitus on auki omalla sivullaan.
            </p>
            {hint && (
              <p role="status" className="bookmarklet-hint">
                Painaminen täällä ei tee mitään: vedä linkki kirjanmerkkipalkkiin.
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
