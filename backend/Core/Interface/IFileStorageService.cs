using System.IO;
using System.Threading.Tasks;

namespace Iterative_Project2.Core.Interface
{
    public interface IFileStorageService
    {
        /// <summary>
        /// Saves the stream under the given folder and returns a storage key
        /// (relative path like "resumes/abc123/9f8e...pdf"). Store this key in the DB.
        /// </summary>
        Task<string> SaveAsync(Stream content, string folder, string extension);

        /// <summary>Opens the file for reading, or returns null if it does not exist.</summary>
        Task<Stream?> OpenReadAsync(string key);

        /// <summary>Deletes the file. Does nothing if it does not exist.</summary>
        Task DeleteAsync(string key);
    }
}