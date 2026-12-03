/** Destination photos: Wikimedia Commons (free licences, credited on /photo-credits).
 *  Served from Wikimedia's image CDN at 960px wide. */
export interface DestinationPhoto { url: string; title: string; author: string; license: string; source: string }

export const DESTINATION_PHOTOS: Record<string, DestinationPhoto> = {
  "auckland": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/ff/Auckland_Skyline_as_seen_from_Devonport_20100128_3.jpg/960px-Auckland_Skyline_as_seen_from_Devonport_20100128_3.jpg",
    "title": "Auckland Skyline as seen from Devonport 20100128 3.jpg",
    "author": "DXR",
    "license": "CC BY-SA 4.0",
    "source": "https://commons.wikimedia.org/wiki/File:Auckland_Skyline_as_seen_from_Devonport_20100128_3.jpg"
  },
  "queenstown": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f6/Queenstown_Bay_Lake_Wakatipu_04.jpg/960px-Queenstown_Bay_Lake_Wakatipu_04.jpg",
    "title": "Queenstown Bay Lake Wakatipu 04.jpg",
    "author": "Krzysztof Golik",
    "license": "CC BY-SA 4.0",
    "source": "https://commons.wikimedia.org/wiki/File:Queenstown_Bay_Lake_Wakatipu_04.jpg"
  },
  "wanaka": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/25/Lake_Wanaka_19.jpg/960px-Lake_Wanaka_19.jpg",
    "title": "Lake Wanaka 19.jpg",
    "author": "Krzysztof Golik",
    "license": "CC BY-SA 4.0",
    "source": "https://commons.wikimedia.org/wiki/File:Lake_Wanaka_19.jpg"
  },
  "wellington": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9e/Clyde_Quay_Wharf_and_Wellington_Harbour%2C_Wellington_2017.jpg/960px-Clyde_Quay_Wharf_and_Wellington_Harbour%2C_Wellington_2017.jpg",
    "title": "Clyde Quay Wharf and Wellington Harbour, Wellington 2017.jpg",
    "author": "Kiwiz1338",
    "license": "CC BY-SA 4.0",
    "source": "https://commons.wikimedia.org/wiki/File:Clyde_Quay_Wharf_and_Wellington_Harbour,_Wellington_2017.jpg"
  },
  "whanganui": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/27/Whanganui_River_to_Dublin_Street_Bridge.jpg/960px-Whanganui_River_to_Dublin_Street_Bridge.jpg",
    "title": "Whanganui River to Dublin Street Bridge.jpg",
    "author": "Ang Wickham",
    "license": "CC BY 2.0",
    "source": "https://commons.wikimedia.org/wiki/File:Whanganui_River_to_Dublin_Street_Bridge.jpg"
  },
  "sydney": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/53/Sydney_Opera_House_and_Harbour_Bridge_Dusk_%282%29_2019-06-21.jpg/960px-Sydney_Opera_House_and_Harbour_Bridge_Dusk_%282%29_2019-06-21.jpg",
    "title": "Sydney Opera House and Harbour Bridge Dusk (2) 2019-06-21.jpg",
    "author": "Benh LIEU SONG (Flickr)",
    "license": "CC BY-SA 4.0",
    "source": "https://commons.wikimedia.org/wiki/File:Sydney_Opera_House_and_Harbour_Bridge_Dusk_(2)_2019-06-21.jpg"
  },
  "gold-coast": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bd/Skyscrapers_along_Surfers_Paradise_Beach%2C_2021%2C_02.jpg/960px-Skyscrapers_along_Surfers_Paradise_Beach%2C_2021%2C_02.jpg",
    "title": "Skyscrapers along Surfers Paradise Beach, 2021, 02.jpg",
    "author": "Kgbo",
    "license": "CC BY-SA 4.0",
    "source": "https://commons.wikimedia.org/wiki/File:Skyscrapers_along_Surfers_Paradise_Beach,_2021,_02.jpg"
  },
  "melbourne": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/12/Northwest_view_of_South_Yarra_skyline_20230221_1.jpg/960px-Northwest_view_of_South_Yarra_skyline_20230221_1.jpg",
    "title": "Northwest view of South Yarra skyline 20230221 1.jpg",
    "author": "DXR",
    "license": "CC BY-SA 4.0",
    "source": "https://commons.wikimedia.org/wiki/File:Northwest_view_of_South_Yarra_skyline_20230221_1.jpg"
  },
  "byron-bay": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/93/Main_Beach_and_Cape_Byron%2C_Byron_Bay%2C_New_South_Wales%2C_Australia_%28Ank_Kumar%2C_Infosys_Limited%29_02.jpg/960px-Main_Beach_and_Cape_Byron%2C_Byron_Bay%2C_New_South_Wales%2C_Australia_%28Ank_Kumar%2C_Infosys_Limited%29_02.jpg",
    "title": "Main Beach and Cape Byron, Byron Bay, New South Wales, Australia (Ank Kumar, Infosys Limited) 02.jpg",
    "author": "Ank Kumar",
    "license": "CC BY-SA 4.0",
    "source": "https://commons.wikimedia.org/wiki/File:Main_Beach_and_Cape_Byron,_Byron_Bay,_New_South_Wales,_Australia_(Ank_Kumar,_Infosys_Limited)_02.jpg"
  },
  "noosa": {
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/25/Noosa_Beach%2C_Noosa_Heads%2C_2024%2C_05.jpg/960px-Noosa_Beach%2C_Noosa_Heads%2C_2024%2C_05.jpg",
    "title": "Noosa Beach, Noosa Heads, 2024, 05.jpg",
    "author": "Kgbo",
    "license": "CC BY-SA 4.0",
    "source": "https://commons.wikimedia.org/wiki/File:Noosa_Beach,_Noosa_Heads,_2024,_05.jpg"
  }
};

export const destPhoto = (slug: string) => DESTINATION_PHOTOS[slug]?.url ?? '/placeholder.svg';
