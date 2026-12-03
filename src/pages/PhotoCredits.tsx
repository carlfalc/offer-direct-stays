import PublicLayout from '@/components/site/PublicLayout';
import { DESTINATION_PHOTOS } from '@/components/site/destinationPhotos';

export default function PhotoCredits() {
  const credits = Object.values(DESTINATION_PHOTOS);
  return (
    <PublicLayout>
      <section className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="text-2xl font-bold text-[#101828]">Destination photo credits</h1>
        <p className="mt-2 text-sm text-[#475467]">Destination photos are from Wikimedia Commons, used under the licences below (resized).</p>
        <ul className="mt-6 divide-y divide-[#E4E7EC] rounded-xl border border-[#E4E7EC]">
          {credits.map((c) => (
            <li key={c.url} className="flex items-center gap-4 p-4 text-sm">
              <img src={c.url} alt="" loading="lazy" className="h-12 w-16 flex-none rounded object-cover" />
              <div className="min-w-0">
                <a href={c.source} target="_blank" rel="noreferrer" className="font-semibold text-[#1E2A4A] underline">{c.title}</a>
                <div className="text-[#475467]">{c.author} · {c.license}</div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </PublicLayout>
  );
}
